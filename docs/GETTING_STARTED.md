# 快速开始指南

欢迎使用 pose-pacman! 本指南将帮助您快速上手项目。

## 📋 目录

1. [项目启动](#项目启动)
2. [功能演示](#功能演示)
3. [配置说明](#配置说明)
4. [开发工作流](#开发工作流)
5. [常见问题](#常见问题)

## 项目启动

### 1. 安装依赖

```bash
npm install
```

### 2. 启动开发服务器

```bash
npm run dev
```

浏览器会自动打开 `http://localhost:5173`

### 3. 开始使用

1. **初始化算法**
   - 点击控制面板的 "Initialize" 按钮
   - 等待YOLO模型加载完成（首次约需10-20秒）

2. **启动摄像头**
   - 点击 "Start" 按钮
   - 授予摄像头权限
   - 开始实时检测！

## 功能演示

### 实时物体检测

应用会自动检测并标注视频中的物体：
- 车辆
- 人
- 动物
- 电子设备
- 等80+种常见物体

### 性能指标

实时显示：
- **FPS**: 每秒处理帧数
- **Detections**: 当前检测数量
- **Processing Time**: 单帧处理时间

### 可调参数

**Frame Rate (帧率)**
- 范围: 1-60 FPS
- 建议: 桌面30 FPS，移动端15-20 FPS
- 影响: 帧率越高，计算量越大

**Confidence Threshold (置信度阈值)**
- 范围: 0-100%
- 建议: 50-70%
- 影响: 阈值越高，检测越准确但数量越少

**Max Detections (最大检测数)**
- 范围: 1-500
- 建议: 50-100
- 影响: 限制同时显示的检测框数量

## 配置说明

### 摄像头配置

编辑 `src/services/CameraService.ts`:

```typescript
this.stream = await navigator.mediaDevices.getUserMedia({
  video: {
    facingMode: 'environment', // 'user' 前置, 'environment' 后置
    width: { ideal: 1280 },    // 理想宽度
    height: { ideal: 720 },    // 理想高度
  },
  audio: false,
});
```

### 算法配置

默认使用COCO-SSD模型，可检测80种物体类别：

```typescript
// src/algorithms/YoloAlgorithm.ts
private config: AlgorithmOptions = {
  confidenceThreshold: 0.5,  // 置信度阈值
  maxDetections: 100,         // 最大检测数
};
```

### 性能配置

在 `vite.config.ts` 中调整构建配置：

```typescript
export default defineConfig({
  build: {
    target: 'esnext',
    minify: 'terser',
    chunkSizeWarningLimit: 1000,
  },
})
```

## 开发工作流

### 项目结构导览

```
src/
├── algorithms/          # 🧠 算法实现
│   ├── IAlgorithm.ts   # 接口定义
│   ├── YoloAlgorithm.ts # YOLO实现
│   └── AlgorithmFactory.ts # 工厂模式
│
├── services/            # 🔧 业务服务
│   ├── CameraService.ts # 摄像头管理
│   └── AIDetectionService.ts # 检测服务
│
├── stores/              # 📦 状态管理
│   ├── cameraStore.ts   # 摄像头状态
│   ├── detectionStore.ts # 检测结果
│   └── algorithmStore.ts # 算法配置
│
└── components/          # 🎨 UI组件
    ├── CameraView.vue   # 视频显示
    └── ControlsPanel.vue # 控制面板
```

### 添加新算法

1. 创建算法类实现 `IAlgorithm` 接口
2. 在 `AlgorithmFactory` 中注册
3. 在UI中添加选项

详见: [docs/ALGORITHM_GUIDE.md](./ALGORITHM_GUIDE.md)

### 调试技巧

#### 1. 查看检测日志

打开浏览器控制台查看:
- 模型加载状态
- 检测结果
- 性能指标
- 错误信息

#### 2. 性能分析

使用Chrome DevTools:
- Performance 面板: 分析帧率
- Memory 面板: 检查内存泄漏
- Network 面板: 监控模型加载

#### 3. Vue DevTools

安装Vue DevTools浏览器扩展:
- 查看组件树
- 检查Pinia状态
- 追踪事件

### 测试

```bash
# 运行类型检查
npm run build

# 预览生产构建
npm run preview
```

## 常见问题

### Q1: 模型加载失败

**原因**: 网络问题或CDN无法访问

**解决**:
1. 检查网络连接
2. 等待片刻后重试
3. 考虑本地托管模型文件

### Q2: 摄像头无法启动

**原因**: 权限未授予或浏览器不支持

**解决**:
1. 确保使用HTTPS或localhost
2. 检查浏览器权限设置
3. 尝试其他浏览器 (推荐Chrome)

### Q3: 检测速度慢

**原因**: 设备性能不足或参数设置不当

**解决**:
1. 降低帧率 (15-20 FPS)
2. 提高置信度阈值 (60-70%)
3. 减少最大检测数 (50)
4. 关闭其他占用GPU的应用

### Q4: 内存占用高

**原因**: 未正确释放资源

**解决**:
1. 定期重启应用
2. 检查是否正确调用 `dispose()`
3. 限制帧率和检测数

### Q5: Android编译错误

**原因**: SDK或JDK版本不匹配

**解决**:
1. 确保安装JDK 17+
2. 检查ANDROID_HOME环境变量
3. 在Android Studio中更新Gradle

## 开发建议

### 代码风格

- 使用TypeScript类型
- 遵循Vue 3 Composition API
- 使用ESLint和Prettier

### 性能优化

1. **懒加载**: 按需加载算法模块
2. **防抖节流**: 限制检测频率
3. **Worker线程**: 在worker中运行推理
4. **缓存**: 缓存检测结果

### 最佳实践

1. **错误处理**: 使用try-catch包裹异步操作
2. **资源清理**: 组件卸载时清理资源
3. **状态管理**: 集中管理应用状态
4. **类型安全**: 充分利用TypeScript

## 下一步

- 📖 阅读 [算法扩展指南](./ALGORITHM_GUIDE.md)
- 🚀 查看 [部署指南](./DEPLOYMENT.md)
- 💡 探索 [示例和最佳实践](#)

## 获取帮助

- 查看项目文档
- 提交GitHub Issue
- 参与社区讨论

## 资源链接

- [Vue 3文档](https://vuejs.org/)
- [TensorFlow.js文档](https://www.tensorflow.org/js)
- [Capacitor文档](https://capacitorjs.com/)
- [COCO数据集](https://cocodataset.org/)

---

开始您的AI检测之旅吧! 🚀
