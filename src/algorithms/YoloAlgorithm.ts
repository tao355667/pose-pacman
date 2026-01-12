import * as cocoSsd from '@tensorflow-models/coco-ssd';
import * as tf from '@tensorflow/tfjs';
import type { IAlgorithm } from './IAlgorithm';
import type { AlgorithmOutput, CameraFrame, AlgorithmInitParams, AlgorithmOptions } from '@/types';
import { useToast } from '@/composables/useToast';
import { CDN_MIRRORS } from '@/services/ModelDownloadService';

/**
 * YOLO目标检测算法实现
 * 基于TensorFlow.js和COCO-SSD模型
 */
export class YoloAlgorithm implements IAlgorithm {
  name = 'YOLO-COCO-SSD';
  version = '1.0.0';

  private model: cocoSsd.ObjectDetection | null = null;
  private initialized = false;
  private config: AlgorithmOptions = {
    confidenceThreshold: 0.5,
    maxDetections: 100,
  };
  private toast = useToast();

  /**
   * 初始化YOLO模型
   */
  async initialize(params?: AlgorithmInitParams): Promise<void> {
    if (this.initialized) {
      console.warn('YOLO model already initialized');
      this.toast.warning('模型已初始化');
      return;
    }

    try {
      this.toast.info('正在初始化AI模型...', 2000);

      // 加载后端
      if (params?.deviceType === 'gpu') {
        console.log('设置WebGL后端...');
        await tf.setBackend('webgl');
        await tf.ready();
        this.toast.info('使用GPU加速', 2000);
      } else if (params?.deviceType === 'cpu') {
        console.log('设置CPU后端...');
        await tf.setBackend('cpu');
        await tf.ready();
        this.toast.info('使用CPU模式', 2000);
      } else {
        console.log('使用默认后端...');
        await tf.ready();
      }
      
      console.log('当前TensorFlow.js后端:', tf.getBackend());

      // 加载COCO-SSD模型，按优先级尝试不同源
      let modelLoaded = false;
      const loadErrors: string[] = [];

      // 1. 首先尝试加载本地模型（最快）
      const localModelPath = `${CDN_MIRRORS.local}/coco-ssd/model.json`;
      try {
        console.log('尝试加载本地模型:', localModelPath);
        this.toast.info('正在加载本地模型...', 2000);
        
        // 检查本地模型是否存在
        const response = await fetch(localModelPath, { method: 'HEAD' });
        if (response.ok) {
          this.model = await cocoSsd.load({
            base: 'lite_mobilenet_v2',
            modelUrl: localModelPath
          });
          console.log('✓ 本地模型加载成功');
          this.toast.success('本地模型加载成功！', 3000);
          modelLoaded = true;
        }
      } catch (localError) {
        console.log('本地模型加载失败:', localError);
        loadErrors.push(`本地: ${(localError as Error).message}`);
      }

      // 2. 如果指定了模型路径，尝试加载
      if (!modelLoaded && params?.modelPath) {
        try {
          console.log('尝试加载指定的模型路径:', params.modelPath);
          this.toast.info('正在加载指定模型...', 2000);
          this.model = await cocoSsd.load({
            base: 'lite_mobilenet_v2',
            modelUrl: params.modelPath
          });
          console.log('✓ 指定模型加载成功');
          this.toast.success('模型加载成功！', 3000);
          modelLoaded = true;
        } catch (pathError) {
          console.log('指定模型加载失败:', pathError);
          loadErrors.push(`指定路径: ${(pathError as Error).message}`);
        }
      }

      // 3. 尝试从 IndexedDB 缓存加载
      if (!modelLoaded) {
        try {
          console.log('尝试从缓存加载模型...');
          this.toast.info('正在检查缓存...', 2000);
          
          // 检查 IndexedDB 中是否有缓存
          const databases = await indexedDB.databases();
          const tfDbs = databases.filter(db => 
            db.name?.toLowerCase().includes('tensorflowjs') || 
            db.name?.toLowerCase().includes('model')
          );
          
          if (tfDbs.length > 0) {
            console.log('📦 发现TensorFlow.js缓存:', tfDbs.map(db => db.name));
            this.toast.info('正在从缓存加载...', 2000);
          }
          
          // 使用默认加载方式（会自动使用缓存）
          this.model = await cocoSsd.load({
            base: 'lite_mobilenet_v2'
          });
          
          console.log('✓ 模型加载成功（来自缓存或CDN）');
          this.toast.success('模型加载成功！', 3000);
          modelLoaded = true;
        } catch (cacheError) {
          console.log('缓存/CDN加载失败:', cacheError);
          loadErrors.push(`缓存/CDN: ${(cacheError as Error).message}`);
        }
      }

      // 如果所有方式都失败
      if (!modelLoaded) {
        const errorDetail = loadErrors.join('\n');
        console.error('所有加载方式都失败:\n', errorDetail);
        throw new Error(`模型加载失败，请检查网络连接或使用本地模型`);
      }

      this.initialized = true;

      // 合并配置
      if (params?.options) {
        this.setConfig(params.options);
      }

      console.log('YOLO model initialized successfully');
      this.toast.success('✨ AI模型初始化完成，可以开始检测了！', 3000);
    } catch (error) {
      console.error('❌ Failed to initialize YOLO model:', error);
      
      // 更详细的错误信息
      let errorMessage = '模型初始化失败';
      if (error instanceof Error) {
        if (error.message.includes('fetch') || error.message.includes('network') || error.message.includes('Failed to fetch')) {
          errorMessage = '网络连接失败，请检查网络或使用本地模型';
        } else if (error.message.includes('IndexedDB')) {
          errorMessage = '缓存访问失败，请检查浏览器设置或使用隐私模式';
        } else {
          errorMessage = `模型加载失败: ${error.message}`;
        }
      }
      
      this.toast.error(errorMessage, 5000);
      throw error;
    }
  }

  /**
   * 检查模型是否已初始化
   */
  isInitialized(): boolean {
    return this.initialized && this.model !== null;
  }

  /**
   * 处理单帧图像进行检测
   */
  async detect(frame: CameraFrame): Promise<AlgorithmOutput> {
    if (!this.isInitialized()) {
      throw new Error('YOLO model not initialized. Call initialize() first.');
    }

    const startTime = performance.now();

    try {
      let imageElement: HTMLImageElement | HTMLCanvasElement;

      // 处理不同类型的输入
      if (frame.data instanceof HTMLCanvasElement) {
        imageElement = frame.data;
      } else if (frame.data instanceof ImageData) {
        const canvas = document.createElement('canvas');
        canvas.width = frame.data.width;
        canvas.height = frame.data.height;
        const ctx = canvas.getContext('2d')!;
        ctx.putImageData(frame.data, 0, 0);
        imageElement = canvas;
      } else {
        // 处理Blob
        imageElement = await this.blobToImage(frame.data as Blob);
      }

      // 运行检测
      const predictions = await this.model!.detect(imageElement);

      // 转换结果格式
      const detections = predictions
        .filter((pred: any) => pred.score > (this.config.confidenceThreshold || 0.5))
        .slice(0, this.config.maxDetections || 100)
        .map((pred: any) => ({
          class: pred.class,
          confidence: pred.score,
          bbox: {
            x: pred.bbox[0],
            y: pred.bbox[1],
            width: pred.bbox[2],
            height: pred.bbox[3],
          },
        }));

      const processingTime = performance.now() - startTime;

      return {
        detections,
        timestamp: frame.timestamp,
        processingTime,
        metadata: {
          frameWidth: frame.width,
          frameHeight: frame.height,
        },
      };
    } catch (error) {
      console.error('Error during YOLO detection:', error);
      throw error;
    }
  }

  /**
   * 批量处理多帧
   */
  async detectBatch(frames: CameraFrame[]): Promise<AlgorithmOutput[]> {
    const results: AlgorithmOutput[] = [];
    for (const frame of frames) {
      const result = await this.detect(frame);
      results.push(result);
    }
    return results;
  }

  /**
   * 释放资源
   */
  async dispose(): Promise<void> {
    if (this.model) {
      // COCO-SSD模型清理
      this.model = null;
    }
    this.initialized = false;
    console.log('YOLO model disposed');
  }

  /**
   * 获取当前配置
   */
  getConfig(): Record<string, any> {
    return { ...this.config };
  }

  /**
   * 设置配置
   */
  setConfig(config: Record<string, any>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * 获取模型信息
   */
  getModelInfo() {
    return {
      name: 'COCO-SSD (Lite MobileNetV2)',
      size: 25.6, // MB
      inputSize: { width: 300, height: 300 },
      outputSize: ['classes', 'scores', 'boxes'],
    };
  }

  /**
   * 将Blob转换为图像元素
   */
  private blobToImage(blob: Blob): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = e.target?.result as string;
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }
}
