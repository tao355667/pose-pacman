/**
 * 关键点数据（用于姿态估计）
 */
export interface Keypoint {
  name: string;
  x: number;
  y: number;
  score: number;
}

/**
 * 算法检测结果类型
 */
export interface DetectionResult {
  class: string;
  confidence: number;
  bbox: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  keypoints?: Keypoint[]; // 可选的关键点数据
  keypointsCount?: number; // 关键点数量
  faceLandmarks?: { // 可选的人脸特征点分组
    silhouette?: Array<{x: number, y: number}>;
    leftEyebrow?: Array<{x: number, y: number}>;
    rightEyebrow?: Array<{x: number, y: number}>;
    leftEye?: Array<{x: number, y: number}>;
    rightEye?: Array<{x: number, y: number}>;
    lips?: Array<{x: number, y: number}>;
    nose?: Array<{x: number, y: number}>;
  };
}

/**
 * 算法执行结果
 */
export interface AlgorithmOutput {
  detections: DetectionResult[];
  timestamp: number;
  processingTime: number;
  metadata?: Record<string, any>; // 额外的元数据
}

/**
 * 算法配置选项
 */
export interface AlgorithmOptions {
  confidenceThreshold?: number;
  nmsThreshold?: number;
  maxDetections?: number;
  [key: string]: any;
}

/**
 * 算法初始化参数
 */
export interface AlgorithmInitParams {
  modelPath?: string;
  deviceType?: 'cpu' | 'gpu' | 'auto';
  options?: AlgorithmOptions;
}

/**
 * 摄像头帧数据
 */
export interface CameraFrame {
  data: ImageData | HTMLCanvasElement | Blob;
  width: number;
  height: number;
  timestamp: number;
}
