import * as faceLandmarksDetection from '@tensorflow-models/face-landmarks-detection';
import * as tf from '@tensorflow/tfjs';
import type { IAlgorithm } from './IAlgorithm';
import type { AlgorithmOutput, CameraFrame, AlgorithmInitParams, AlgorithmOptions } from '@/types';
import { useToast } from '@/composables/useToast';
import { modelDownloadService } from '@/services/ModelDownloadService';

/**
 * 人脸特征点检测算法实现
 * 基于TensorFlow.js和MediaPipe FaceMesh模型
 */
export class FaceAlgorithm implements IAlgorithm {
  name = 'MediaPipe-FaceMesh';
  version = '1.0.0';

  private detector: faceLandmarksDetection.FaceLandmarksDetector | null = null;
  private initialized = false;
  private config: AlgorithmOptions = {
    confidenceThreshold: 0.5,
    maxDetections: 10,
  };
  private toast = useToast();

  /**
   * 检查是否已初始化
   */
  isInitialized(): boolean {
    return this.initialized;
  }

  /**
   * 初始化人脸特征点检测模型
   */
  async initialize(params?: AlgorithmInitParams): Promise<void> {
    if (this.initialized) {
      console.warn('Face mesh model already initialized');
      this.toast.warning('模型已初始化');
      return;
    }

    try {
      this.toast.info('正在初始化人脸特征点检测模型...', 2000);

      // 加载后端
      if (params?.deviceType === 'gpu') {
        await tf.setBackend('webgl');
        this.toast.info('使用GPU加速', 2000);
      } else if (params?.deviceType === 'cpu') {
        await tf.setBackend('cpu');
        this.toast.info('使用CPU模式', 2000);
      } else {
        await tf.setBackend('webgl');
      }

      await tf.ready();

      // 获取最佳可用的 MediaPipe CDN 路径
      console.log('正在检测最佳 CDN 源...');
      this.toast.info('正在检测最佳下载源...', 2000);
      const solutionPath = await modelDownloadService.getMediaPipeSolutionPath('face_mesh');
      console.log('使用 MediaPipe Face Mesh 路径:', solutionPath);

      // 加载MediaPipe FaceMesh模型
      console.log('加载MediaPipe FaceMesh模型...');
      this.toast.info('正在加载模型...', 2000);

      const model = faceLandmarksDetection.SupportedModels.MediaPipeFaceMesh;
      const detectorConfig: faceLandmarksDetection.MediaPipeFaceMeshMediaPipeModelConfig = {
        runtime: 'mediapipe',
        solutionPath: solutionPath,
        refineLandmarks: true, // 启用精细特征点（包括虹膜）
        maxFaces: this.config.maxDetections || 10,
      };

      this.detector = await faceLandmarksDetection.createDetector(model, detectorConfig);

      console.log('✓ MediaPipe FaceMesh模型加载成功');
      this.toast.success('人脸特征点检测模型加载成功！', 3000);

      this.initialized = true;

      // 合并配置
      if (params?.options) {
        this.setConfig(params.options);
      }

      console.log('Face Algorithm initialized successfully');
    } catch (error) {
      console.error('Failed to initialize face mesh model:', error);
      this.toast.error('人脸特征点检测模型初始化失败，请检查网络连接', 3000);
      throw error;
    }
  }

  /**
   * 检测人脸特征点
   */
  async detect(frame: CameraFrame): Promise<AlgorithmOutput> {
    if (!this.detector || !this.initialized) {
      throw new Error('Face mesh detector not initialized');
    }

    const startTime = performance.now();

    try {
      // 将frame.data转换为HTMLVideoElement或HTMLCanvasElement
      let inputElement: HTMLVideoElement | HTMLCanvasElement;
      if (frame.data instanceof HTMLCanvasElement) {
        inputElement = frame.data;
      } else if (frame.data instanceof ImageData) {
        // 创建canvas并绘制ImageData
        const canvas = document.createElement('canvas');
        canvas.width = frame.width;
        canvas.height = frame.height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.putImageData(frame.data, 0, 0);
        }
        inputElement = canvas;
      } else {
        throw new Error('Unsupported frame data type for face detection');
      }

      // 执行人脸检测
      const faces = await this.detector.estimateFaces(inputElement, {
        flipHorizontal: false,
      });

      const endTime = performance.now();
      const processingTime = endTime - startTime;

      // 转换为统一的检测结果格式
      // 注意：FaceMesh模型的Face对象没有score属性，所有检测到的人脸置信度都视为1
      const detections = faces
        .map((face) => {
          // 计算包围框
          const keypoints = face.keypoints;
          
          if (keypoints.length === 0) {
            return null;
          }

          const xs = keypoints.map(kp => kp.x);
          const ys = keypoints.map(kp => kp.y);
          const minX = Math.min(...xs);
          const minY = Math.min(...ys);
          const maxX = Math.max(...xs);
          const maxY = Math.max(...ys);

          // 添加边距
          const padding = 10;
          const bbox = {
            x: Math.max(0, minX - padding),
            y: Math.max(0, minY - padding),
            width: maxX - minX + padding * 2,
            height: maxY - minY + padding * 2,
          };

          return {
            class: 'face',
            confidence: 1, // FaceMesh没有score，默认为1
            bbox,
            keypoints: keypoints.map(kp => ({
              name: kp.name || '',
              x: kp.x,
              y: kp.y,
              score: 1, // FaceMesh没有单独的keypoint score
            })),
            faceLandmarks: {
              silhouette: this.getLandmarksByName(keypoints, 'face_oval'),
              leftEyebrow: this.getLandmarksByName(keypoints, 'left_eyebrow'),
              rightEyebrow: this.getLandmarksByName(keypoints, 'right_eyebrow'),
              leftEye: this.getLandmarksByName(keypoints, 'left_eye'),
              rightEye: this.getLandmarksByName(keypoints, 'right_eye'),
              lips: this.getLandmarksByName(keypoints, 'lips'),
              nose: this.getLandmarksByName(keypoints, 'nose'),
            },
          };
        })
        .filter(det => det !== null) as any[];

      return {
        detections,
        timestamp: Date.now(),
        processingTime,
        metadata: {
          modelName: this.name,
          backend: tf.getBackend(),
        },
      };
    } catch (error) {
      console.error('Face detection error:', error);
      throw error;
    }
  }

  /**
   * 根据名称获取特征点组
   */
  private getLandmarksByName(keypoints: any[], namePattern: string): Array<{x: number, y: number}> {
    return keypoints
      .filter(kp => kp.name && kp.name.includes(namePattern))
      .map(kp => ({ x: kp.x, y: kp.y }));
  }

  /**
   * 批量检测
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
   * 获取配置
   */
  getConfig(): AlgorithmOptions {
    return { ...this.config };
  }

  /**
   * 设置配置
   */
  setConfig(config: Partial<AlgorithmOptions>): void {
    this.config = { ...this.config, ...config };
    // 如果detector已初始化且maxDetections改变，需要重新创建detector
    console.log('Config updated:', this.config);
  }

  /**
   * 获取模型信息
   */
  getModelInfo(): { name: string; size: number; inputSize?: { width: number; height: number }; outputSize?: string[] } {
    return {
      name: this.name,
      size: 0, // MediaPipe FaceMesh模型大小未知
      inputSize: { width: 192, height: 192 },
      outputSize: ['468个特征点'], // FaceMesh检测468个特征点
    };
  }

  /**
   * 释放资源
   */
  async dispose(): Promise<void> {
    if (this.detector) {
      this.detector.dispose();
      this.detector = null;
    }
    this.initialized = false;
    console.log('Face algorithm disposed');
  }
}
