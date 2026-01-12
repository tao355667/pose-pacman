import type { IAlgorithm } from './IAlgorithm';
import { YoloAlgorithm } from './YoloAlgorithm';
import { FaceAlgorithm } from './FaceAlgorithm';
import { MediaPipePoseAlgorithm } from './MediaPipePoseAlgorithm';

/**
 * 算法工厂 - 用于管理和获取不同的算法实例
 */
export class AlgorithmFactory {
  private static algorithms: Map<string, IAlgorithm> = new Map();

  /**
   * 注册算法
   */
  static registerAlgorithm(name: string, algorithm: IAlgorithm): void {
    this.algorithms.set(name, algorithm);
    console.log(`Algorithm registered: ${name}`);
  }

  /**
   * 获取算法实例
   */
  static getAlgorithm(name: string): IAlgorithm | null {
    return this.algorithms.get(name) || null;
  }

  /**
   * 获取所有可用的算法
   */
  static getAvailableAlgorithms(): string[] {
    return Array.from(this.algorithms.keys());
  }

  /**
   * 移除算法
   */
  static removeAlgorithm(name: string): void {
    this.algorithms.delete(name);
    console.log(`Algorithm removed: ${name}`);
  }

  /**
   * 清空所有算法
   */
  static clear(): void {
    this.algorithms.clear();
  }

  /**
   * 初始化默认算法
   */
  static initializeDefaults(): void {
    this.registerAlgorithm('yolo', new YoloAlgorithm());
    this.registerAlgorithm('face', new FaceAlgorithm());
    this.registerAlgorithm('mediapipe-pose', new MediaPipePoseAlgorithm());
    // 可以在这里添加更多的默认算法
  }
}

// 初始化默认算法
AlgorithmFactory.initializeDefaults();
