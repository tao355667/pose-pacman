/**
 * 模型下载服务
 * 提供国内可用的模型下载镜像和本地备用方案
 */

/**
 * CDN 镜像源配置
 */
export const CDN_MIRRORS = {
  // jsDelivr Fastly - 国内可用
  jsdelivr: 'https://fastly.jsdelivr.net/npm',
  // unpkg
  unpkg: 'https://unpkg.com',
  // 本地模型（项目内）
  local: '/models',
} as const;

/**
 * 模型路径配置
 */
export interface ModelConfig {
  name: string;
  description: string;
  // 各个 CDN 的完整路径
  paths: {
    jsdelivr?: string;
    jsdelivrFastly?: string;
    unpkg?: string;
    cdnjs?: string;
    local?: string;
  };
  // 模型文件列表（用于预下载检查）
  files?: string[];
}

/**
 * 所有模型的配置
 */
export const MODEL_CONFIGS: Record<string, ModelConfig> = {
  // MediaPipe Face Mesh
  'mediapipe-face-mesh': {
    name: 'MediaPipe Face Mesh',
    description: '人脸特征点检测模型',
    paths: {
      local: `${CDN_MIRRORS.local}/mediapipe-face-mesh`,
      jsdelivr: `${CDN_MIRRORS.jsdelivr}/@mediapipe/face_mesh`,
      unpkg: `${CDN_MIRRORS.unpkg}/@mediapipe/face_mesh`,
    },
    files: [
      'face_mesh_solution_packed_assets.data',
      'face_mesh_solution_packed_assets_loader.js',
      'face_mesh_solution_simd_wasm_bin.js',
      'face_mesh_solution_simd_wasm_bin.wasm',
      'face_mesh.binarypb',
    ],
  },

  // MediaPipe Pose (BlazePose)
  'mediapipe-pose': {
    name: 'MediaPipe Pose',
    description: 'MediaPipe 姿态估计模型',
    paths: {
      local: `${CDN_MIRRORS.local}/mediapipe-pose`,
      jsdelivr: `${CDN_MIRRORS.jsdelivr}/@mediapipe/pose`,
      unpkg: `${CDN_MIRRORS.unpkg}/@mediapipe/pose`,
    },
    files: [
      'pose_solution_packed_assets.data',
      'pose_solution_packed_assets_loader.js',
      'pose_solution_simd_wasm_bin.js',
      'pose_solution_simd_wasm_bin.wasm',
      'pose_landmark_full.tflite',
    ],
  },

  // COCO-SSD (本地已有)
  'coco-ssd': {
    name: 'COCO-SSD',
    description: '目标检测模型',
    paths: {
      local: `${CDN_MIRRORS.local}/coco-ssd`,
      jsdelivr: `${CDN_MIRRORS.jsdelivr}/@tensorflow-models/coco-ssd`,
    },
  },
};

/**
 * 模型下载服务类
 */
export class ModelDownloadService {
  private static instance: ModelDownloadService;

  private constructor() {}

  static getInstance(): ModelDownloadService {
    if (!ModelDownloadService.instance) {
      ModelDownloadService.instance = new ModelDownloadService();
    }
    return ModelDownloadService.instance;
  }

  /**
   * 获取模型的最佳可用路径
   * 会按优先级尝试各个镜像
   */
  async getBestModelPath(modelId: string): Promise<string | null> {
    const config = MODEL_CONFIGS[modelId];
    if (!config) {
      console.warn(`未找到模型配置: ${modelId}`);
      return null;
    }

    const paths = config.paths;
    const priorityOrder: (keyof typeof paths)[] = [
      'local',        // 本地优先
      'jsdelivr',     // jsDelivr Fastly 国内可用
      'unpkg',        // unpkg 备用
    ];

    for (const source of priorityOrder) {
      const path = paths[source];
      if (path) {
        // 本地路径特殊处理
        if (source === 'local') {
          const isAvailable = await this.checkLocalModelAvailability(modelId, path);
          if (isAvailable) {
            console.log(`✅ 模型 ${modelId} 使用本地源: ${path}`);
            return path;
          } else {
            console.log(`❌ 模型 ${modelId} 本地源不可用: ${path}`);
          }
        } else {
          const isAvailable = await this.checkUrlAvailability(path);
          if (isAvailable) {
            console.log(`✅ 模型 ${modelId} 使用源: ${source} (${path})`);
            return path;
          } else {
            console.log(`❌ 模型 ${modelId} 源不可用: ${source} (${path})`);
          }
        }
      }
    }

    console.error(`所有镜像源都不可用: ${modelId}`);
    return null;
  }

  /**
   * 检查 URL 是否可用
   */
  async checkUrlAvailability(url: string, timeout = 5000): Promise<boolean> {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeout);

      const response = await fetch(url, {
        method: 'HEAD',
        signal: controller.signal,
        mode: 'cors',
      });

      clearTimeout(timeoutId);
      return response.ok;
    } catch (error) {
      console.log(`URL 检查失败: ${url}`, error);
      return false;
    }
  }

  /**
   * 检查本地模型是否可用
   */
  async checkLocalModelAvailability(modelId: string, basePath: string): Promise<boolean> {
    // 根据模型类型检查特定文件
    const testFiles: Record<string, string> = {
      'mediapipe-face-mesh': 'face_mesh.binarypb',
      'mediapipe-pose': 'pose_landmark_full.tflite',
      'coco-ssd': 'model.json',
    };

    const testFile = testFiles[modelId];
    if (!testFile) {
      return false;
    }

    const testUrl = `${basePath}/${testFile}`;
    
    try {
      const response = await fetch(testUrl, {
        method: 'GET',
        cache: 'no-cache',
      });
      
      if (response.ok) {
        console.log(`✅ 本地模型文件存在: ${testUrl}`);
        return true;
      }
      return false;
    } catch (error) {
      console.log(`本地模型检查失败: ${testUrl}`, error);
      return false;
    }
  }

  /**
   * 获取 MediaPipe 解决方案路径
   * 自动选择可用的 CDN
   */
  async getMediaPipeSolutionPath(solutionName: 'face_mesh' | 'pose'): Promise<string> {
    const modelId = solutionName === 'face_mesh' ? 'mediapipe-face-mesh' : 'mediapipe-pose';
    const bestPath = await this.getBestModelPath(modelId);
    
    if (bestPath) {
      return bestPath;
    }

    // 默认使用 jsDelivr
    return `${CDN_MIRRORS.jsdelivr}/@mediapipe/${solutionName}`;
  }

  /**
   * 预检查所有模型的可用性
   */
  async checkAllModelsAvailability(): Promise<Record<string, boolean>> {
    const results: Record<string, boolean> = {};

    for (const modelId of Object.keys(MODEL_CONFIGS)) {
      const path = await this.getBestModelPath(modelId);
      results[modelId] = path !== null;
    }

    return results;
  }

  /**
   * 获取模型配置
   */
  getModelConfig(modelId: string): ModelConfig | null {
    return MODEL_CONFIGS[modelId] || null;
  }

  /**
   * 获取所有模型配置
   */
  getAllModelConfigs(): Record<string, ModelConfig> {
    return MODEL_CONFIGS;
  }
}

// 导出单例
export const modelDownloadService = ModelDownloadService.getInstance();
