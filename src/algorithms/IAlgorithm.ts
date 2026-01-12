import type { AlgorithmOutput, CameraFrame, AlgorithmInitParams } from '@/types';

/**
 * 算法基础接口
 * 所有算法实现必须继承此接口
 */
export interface IAlgorithm {
  /**
   * 算法名称
   */
  name: string;

  /**
   * 算法版本
   */
  version: string;

  /**
   * 初始化算法
   */
  initialize(params?: AlgorithmInitParams): Promise<void>;

  /**
   * 检查算法是否已初始化
   */
  isInitialized(): boolean;

  /**
   * 处理单帧图像
   */
  detect(frame: CameraFrame): Promise<AlgorithmOutput>;

  /**
   * 批量处理多帧
   */
  detectBatch(frames: CameraFrame[]): Promise<AlgorithmOutput[]>;

  /**
   * 释放资源
   */
  dispose(): Promise<void>;

  /**
   * 获取算法配置
   */
  getConfig(): Record<string, any>;

  /**
   * 设置算法配置
   */
  setConfig(config: Record<string, any>): void;

  /**
   * 获取模型大小信息
   */
  getModelInfo(): {
    name: string;
    size: number;
    inputSize?: { width: number; height: number };
    outputSize?: string[];
  };
}
