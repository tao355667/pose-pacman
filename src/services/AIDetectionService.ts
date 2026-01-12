import type { IAlgorithm } from '@/algorithms';
import { AlgorithmFactory } from '@/algorithms';
import type { AlgorithmOutput, CameraFrame, AlgorithmInitParams } from '@/types';

/**
 * AI检测服务 - 管理算法的初始化和推理
 */
export class AIDetectionService {
  private algorithm: IAlgorithm | null = null;
  private algorithmName: string = 'yolo';

  /**
   * 初始化服务
   */
  async initialize(algorithmName: string = 'yolo', params?: AlgorithmInitParams): Promise<void> {
    try {
      // 如果正在切换到不同的算法，先释放旧的
      if (this.algorithm && this.algorithmName !== algorithmName) {
        console.log(`切换算法: ${this.algorithmName} -> ${algorithmName}`);
        await this.algorithm.dispose();
        this.algorithm = null;
      }
      
      this.algorithmName = algorithmName;
      const algorithm = AlgorithmFactory.getAlgorithm(algorithmName);

      if (!algorithm) {
        throw new Error(`Algorithm not found: ${algorithmName}`);
      }

      this.algorithm = algorithm;
      await this.algorithm.initialize(params);
      console.log(`AI Detection Service initialized with ${algorithmName}`);
    } catch (error) {
      console.error('Failed to initialize AI Detection Service:', error);
      throw error;
    }
  }

  /**
   * 运行检测
   */
  async detect(frame: CameraFrame): Promise<AlgorithmOutput> {
    if (!this.algorithm) {
      throw new Error('Algorithm not initialized. Call initialize() first.');
    }

    return this.algorithm.detect(frame);
  }

  /**
   * 批量检测
   */
  async detectBatch(frames: CameraFrame[]): Promise<AlgorithmOutput[]> {
    if (!this.algorithm) {
      throw new Error('Algorithm not initialized. Call initialize() first.');
    }

    return this.algorithm.detectBatch(frames);
  }

  /**
   * 切换算法
   */
  async switchAlgorithm(algorithmName: string, params?: AlgorithmInitParams): Promise<void> {
    // 释放旧算法资源
    if (this.algorithm && this.algorithmName !== algorithmName) {
      await this.algorithm.dispose();
    }

    // 初始化新算法
    await this.initialize(algorithmName, params);
  }

  /**
   * 获取可用算法列表
   */
  getAvailableAlgorithms(): string[] {
    return AlgorithmFactory.getAvailableAlgorithms();
  }

  /**
   * 获取当前算法信息
   */
  getCurrentAlgorithmInfo() {
    if (!this.algorithm) return null;

    return {
      name: this.algorithm.name,
      version: this.algorithm.version,
      config: this.algorithm.getConfig(),
      modelInfo: this.algorithm.getModelInfo(),
    };
  }

  /**
   * 更新算法配置
   */
  updateConfig(config: Record<string, any>): void {
    if (!this.algorithm) {
      throw new Error('Algorithm not initialized');
    }

    this.algorithm.setConfig(config);
  }

  /**
   * 释放服务资源
   */
  async dispose(): Promise<void> {
    if (this.algorithm) {
      await this.algorithm.dispose();
      this.algorithm = null;
    }
  }

  /**
   * 检查算法是否已初始化
   */
  isInitialized(): boolean {
    return this.algorithm !== null && this.algorithm.isInitialized();
  }

  /**
   * 获取当前算法名称
   */
  getCurrentAlgorithmName(): string {
    return this.algorithmName;
  }
}
