# 算法扩展指南

本项目使用接口模式实现算法的解耦，使您可以轻松添加新的AI算法。

## 算法接口说明

所有算法都必须实现 `IAlgorithm` 接口：

```typescript
export interface IAlgorithm {
  name: string;              // 算法名称
  version: string;           // 版本号
  
  // 初始化算法
  initialize(params?: AlgorithmInitParams): Promise<void>;
  
  // 检查是否已初始化
  isInitialized(): boolean;
  
  // 处理单帧
  detect(frame: CameraFrame): Promise<AlgorithmOutput>;
  
  // 批量处理
  detectBatch(frames: CameraFrame[]): Promise<AlgorithmOutput[]>;
  
  // 释放资源
  dispose(): Promise<void>;
  
  // 配置管理
  getConfig(): Record<string, any>;
  setConfig(config: Record<string, any>): void;
  
  // 模型信息
  getModelInfo(): { name: string; size: number; inputSize?: any; outputSize?: any };
}
```

## 添加新算法步骤

### 1. 创建算法实现文件

在 `src/algorithms/` 目录下创建新的算法文件，例如 `MyCustomAlgorithm.ts`:

```typescript
import type { IAlgorithm } from './IAlgorithm';
import type { AlgorithmOutput, CameraFrame, AlgorithmInitParams } from '@/types';

export class MyCustomAlgorithm implements IAlgorithm {
  name = 'My Custom Algorithm';
  version = '1.0.0';

  private model: any = null;
  private initialized = false;
  private config = {
    threshold: 0.5,
    // 其他配置...
  };

  async initialize(params?: AlgorithmInitParams): Promise<void> {
    try {
      // 加载模型
      this.model = await loadYourModel();
      this.initialized = true;
      
      if (params?.options) {
        this.setConfig(params.options);
      }
      
      console.log('Algorithm initialized');
    } catch (error) {
      console.error('Failed to initialize:', error);
      throw error;
    }
  }

  isInitialized(): boolean {
    return this.initialized && this.model !== null;
  }

  async detect(frame: CameraFrame): Promise<AlgorithmOutput> {
    if (!this.isInitialized()) {
      throw new Error('Algorithm not initialized');
    }

    const startTime = performance.now();

    // 处理图像
    const imageElement = await this.processFrame(frame);

    // 运行推理
    const predictions = await this.model.predict(imageElement);

    // 转换结果格式
    const detections = predictions.map(pred => ({
      class: pred.label,
      confidence: pred.score,
      bbox: {
        x: pred.x,
        y: pred.y,
        width: pred.width,
        height: pred.height,
      },
    }));

    return {
      detections,
      timestamp: frame.timestamp,
      processingTime: performance.now() - startTime,
      frameWidth: frame.width,
      frameHeight: frame.height,
    };
  }

  async detectBatch(frames: CameraFrame[]): Promise<AlgorithmOutput[]> {
    const results: AlgorithmOutput[] = [];
    for (const frame of frames) {
      results.push(await this.detect(frame));
    }
    return results;
  }

  async dispose(): Promise<void> {
    if (this.model) {
      // 清理模型
      this.model = null;
    }
    this.initialized = false;
  }

  getConfig(): Record<string, any> {
    return { ...this.config };
  }

  setConfig(config: Record<string, any>): void {
    this.config = { ...this.config, ...config };
  }

  getModelInfo() {
    return {
      name: 'My Custom Model',
      size: 50, // MB
      inputSize: { width: 640, height: 640 },
      outputSize: ['detections'],
    };
  }

  private async processFrame(frame: CameraFrame): Promise<HTMLImageElement | HTMLCanvasElement> {
    // 处理帧数据
    if (frame.data instanceof HTMLCanvasElement) {
      return frame.data;
    }
    // 处理其他类型...
  }
}
```

### 2. 注册算法

在 `src/algorithms/AlgorithmFactory.ts` 中注册您的算法：

```typescript
import { MyCustomAlgorithm } from './MyCustomAlgorithm';

// 在 initializeDefaults 方法中添加
static initializeDefaults(): void {
  this.registerAlgorithm('yolo', new YoloAlgorithm());
  this.registerAlgorithm('mycustom', new MyCustomAlgorithm()); // 新增
}
```

### 3. 更新导出

在 `src/algorithms/index.ts` 中导出新算法：

```typescript
export { MyCustomAlgorithm } from './MyCustomAlgorithm';
```

### 4. 更新UI选择器

在 `src/components/ControlsPanel.vue` 中添加选项：

```vue
<select v-model="algorithmStore.currentAlgorithm" :disabled="isLoading">
  <option value="yolo">YOLO (COCO-SSD)</option>
  <option value="mycustom">My Custom Algorithm</option> <!-- 新增 -->
</select>
```

## 常用算法框架集成示例

### TensorFlow.js

```typescript
import * as tf from '@tensorflow/tfjs';

async initialize() {
  await tf.setBackend('webgl');
  this.model = await tf.loadGraphModel('path/to/model.json');
}

async detect(frame: CameraFrame) {
  const tensor = tf.browser.fromPixels(imageElement);
  const predictions = await this.model.predict(tensor);
  // 处理结果...
}
```

### ONNX Runtime Web

```typescript
import * as ort from 'onnxruntime-web';

async initialize() {
  this.session = await ort.InferenceSession.create('path/to/model.onnx');
}

async detect(frame: CameraFrame) {
  const tensor = new ort.Tensor('float32', imageData, [1, 3, 640, 640]);
  const results = await this.session.run({ input: tensor });
  // 处理结果...
}
```

### MediaPipe

```typescript
import { ObjectDetector, FilesetResolver } from '@mediapipe/tasks-vision';

async initialize() {
  const vision = await FilesetResolver.forVisionTasks('path/to/wasm');
  this.detector = await ObjectDetector.createFromOptions(vision, {
    baseOptions: { modelAssetPath: 'path/to/model' },
  });
}

async detect(frame: CameraFrame) {
  const results = this.detector.detect(imageElement);
  // 处理结果...
}
```

## 算法配置最佳实践

1. **配置验证** - 验证用户输入的配置参数
2. **错误处理** - 提供详细的错误信息
3. **资源管理** - 正确实现 `dispose()` 方法
4. **性能优化** - 使用批处理和缓存
5. **日志记录** - 记录关键操作和错误

## 类型定义参考

### CameraFrame
```typescript
interface CameraFrame {
  data: ImageData | HTMLCanvasElement | Blob;
  width: number;
  height: number;
  timestamp: number;
}
```

### DetectionResult
```typescript
interface DetectionResult {
  class: string;
  confidence: number;
  bbox: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
}
```

### AlgorithmOutput
```typescript
interface AlgorithmOutput {
  detections: DetectionResult[];
  timestamp: number;
  processingTime: number;
  frameWidth: number;
  frameHeight: number;
}
```

## 测试建议

1. 单独测试算法初始化
2. 测试不同输入格式
3. 性能基准测试
4. 内存泄漏检查
5. 边界条件测试

## 常见问题

### Q: 如何优化推理速度？
A: 使用GPU加速、减小输入尺寸、使用量化模型

### Q: 如何处理不同的图像格式？
A: 在 `processFrame` 方法中实现格式转换

### Q: 如何支持视频流？
A: 实现 `detectBatch` 方法进行批量处理

### Q: 如何添加后处理？
A: 在 `detect` 方法中处理原始输出，应用NMS等技术
