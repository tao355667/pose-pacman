import * as poseDetection from '@tensorflow-models/pose-detection';
import * as tf from '@tensorflow/tfjs';
import type { IAlgorithm } from './IAlgorithm';
import type { AlgorithmOutput, CameraFrame, AlgorithmInitParams, AlgorithmOptions } from '@/types';
import { useToast } from '@/composables/useToast';
import { modelDownloadService } from '@/services/ModelDownloadService';

/**
 * MediaPipe姿态估计算法实现
 * 基于TensorFlow.js和MediaPipe Pose模型
 */
export class MediaPipePoseAlgorithm implements IAlgorithm {
  name = 'MediaPipe-Pose';
  version = '1.0.0';

  private detector: poseDetection.PoseDetector | null = null;
  private initialized = false;
  private config: AlgorithmOptions = {
    confidenceThreshold: 0.5,
    maxDetections: 5,
  };
  private toast = useToast();

  /**
   * 检查是否已初始化
   */
  isInitialized(): boolean {
    return this.initialized;
  }

  /**
   * 初始化MediaPipe姿态估计模型
   */
  async initialize(params?: AlgorithmInitParams): Promise<void> {
    if (this.initialized) {
      console.warn('MediaPipe Pose model already initialized');
      this.toast.warning('模型已初始化');
      return;
    }

    try {
      this.toast.info('正在初始化MediaPipe姿态估计模型...', 2000);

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
      const solutionPath = await modelDownloadService.getMediaPipeSolutionPath('pose');
      console.log('使用 MediaPipe Pose 路径:', solutionPath);

      // 加载MediaPipe Pose模型
      console.log('加载MediaPipe Pose模型...');
      this.toast.info('正在加载模型...', 2000);

      const model = poseDetection.SupportedModels.BlazePose;
      const detectorConfig: poseDetection.BlazePoseMediaPipeModelConfig = {
        runtime: 'mediapipe',
        solutionPath: solutionPath,
        modelType: 'full', // 使用完整模型（更准确）
        enableSmoothing: true,
      };

      this.detector = await poseDetection.createDetector(model, detectorConfig);

      console.log('✓ MediaPipe Pose模型加载成功');
      this.toast.success('MediaPipe姿态估计模型加载成功！', 3000);

      this.initialized = true;

      // 合并配置
      if (params?.options) {
        this.setConfig(params.options);
      }

      console.log('MediaPipe Pose Algorithm initialized successfully');
    } catch (error) {
      console.error('Failed to initialize MediaPipe Pose model:', error);
      this.toast.error('MediaPipe姿态估计模型初始化失败，请检查网络连接', 3000);
      throw error;
    }
  }

  /**
   * 检测姿态关键点
   */
  async detect(frame: CameraFrame): Promise<AlgorithmOutput> {
    if (!this.detector || !this.initialized) {
      throw new Error('MediaPipe Pose detector not initialized');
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
        throw new Error('Unsupported frame data type for MediaPipe Pose detection');
      }

      // 执行姿态检测
      const poses = await this.detector.estimatePoses(inputElement, {
        flipHorizontal: false,
      });

      const endTime = performance.now();
      const processingTime = endTime - startTime;

      console.log('🔍 MediaPipe Pose 原始检测结果:', {
        posesCount: poses.length,
        poses: poses.map(p => ({
          score: p.score,
          keypointsCount: p.keypoints?.length
        }))
      });

      // 转换为统一的检测结果格式
      const threshold = this.config.confidenceThreshold ?? 0.5;
      console.log('⚙️ 置信度阈值:', threshold);
      
      const detections = poses
        .map((pose) => {
          // 计算包围框
          const keypoints = pose.keypoints.filter(kp => kp.score && kp.score > 0.3);
          
          if (keypoints.length === 0) {
            return null;
          }

          const xs = keypoints.map(kp => kp.x);
          const ys = keypoints.map(kp => kp.y);
          const minX = Math.min(...xs);
          const minY = Math.min(...ys);
          const maxX = Math.max(...xs);
          const maxY = Math.max(...ys);

          const confidence = pose.score ?? 1.0; // MediaPipe BlazePose 可能没有 score，默认为1.0
          
          console.log('✅ 创建检测结果:', {
            class: 'person',
            confidence,
            keypointsCount: pose.keypoints.length,
            bbox: { minX, minY, maxX, maxY }
          });

          return {
            class: 'person',
            confidence,
            bbox: {
              x: minX,
              y: minY,
              width: maxX - minX,
              height: maxY - minY,
            },
            keypoints: pose.keypoints.map(kp => ({
              name: kp.name || '',
              x: kp.x,
              y: kp.y,
              score: kp.score || 0,
            })),
            keypointsCount: pose.keypoints.length, // MediaPipe Pose有33个关键点
          };
        })
        .filter(det => det !== null) as any[];

      console.log('📊 最终检测结果数量:', detections.length);

      return {
        detections,
        timestamp: Date.now(),
        processingTime,
        metadata: {
          modelName: this.name,
          backend: tf.getBackend(),
          keypointsPerPose: 33,
        },
      };
    } catch (error) {
      console.error('MediaPipe Pose detection error:', error);
      throw error;
    }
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
  }

  /**
   * 获取模型信息
   */
  getModelInfo(): { name: string; size: number; inputSize?: { width: number; height: number }; outputSize?: string[] } {
    return {
      name: this.name,
      size: 0, // MediaPipe Pose模型大小未知
      inputSize: { width: 256, height: 256 }, // MediaPipe Pose输入大小
      outputSize: ['33个关键点'], // MediaPipe Pose检测33个关键点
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
    console.log('MediaPipe Pose algorithm disposed');
  }
}
