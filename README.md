# Pose-estimation Pacman game
基于姿态估计的吃豆人游戏

[English](#english) | [简体中文](#简体中文)

## English

This is a pose-estimation-driven Pacman game. Players control Pacman with body movements to eat pellets and score points. The project also includes a "Detector" page for model loading, camera control, and detection tuning, which is useful for fitness interactions and demos.

### Highlights

- Pose-estimation gameplay with countdown, scoring, and multi-round sessions
- Real-time camera input with auto fullscreen and mirrored view
- Clear model loading/cache status and error feedback
- "Detector" page for algorithm switching and parameter tuning
- One codebase for Web and mobile (Capacitor)

### Quick Start

#### Requirements

- Node.js 16+
- npm or yarn

#### Install

```bash
npm install
```

#### Local Development

```bash
npm run dev
```

Visit `http://localhost:5173`

### Gameplay (Pacman Page)

1. The pose model loads automatically on first entry
2. Click "Start" and grant camera permissions
3. Move your body to control Pacman and finish each pellet group
4. After all groups are cleared, results are shown; click the canvas or press Space to start a new round

### Pages

- Pacman: main gameplay page with camera, score, and fullscreen
- Detector: model/camera console for algorithm switching and tuning

### Screenshots

![Pacman page](md-img/pacman-page.png)
![Pacman camera view](md-img/pacman-camera.png)
![Detector page](md-img/detector-page.png)

### Project Structure

```
src/
├── algorithms/              # Algorithms and factory
├── components/              # Reusable components
├── layouts/                 # Layouts
├── services/                # Camera and detection services
├── stores/                  # Pinia stores
├── views/                   # Pages (Pacman/Detector)
├── App.vue
└── main.ts
```

### Commands

```bash
# Start dev server
npm run dev

# Build web
npm run build

# Capacitor sync (mobile)
npm run cap:sync
```

### Tech Stack

- Vue 3 + Vite
- TypeScript
- Ant Design Vue
- Pinia
- MediaPipe Pose / Pose estimation
- Capacitor (mobile wrapper)

### Docs

- `docs/PROJECT_SUMMARY.md`
- `docs/GETTING_STARTED.md`
- `docs/DEPLOYMENT.md`
- `docs/ALGORITHM_GUIDE.md`

### License

MIT

## 简体中文

这是一个基于姿态估计的互动吃豆人游戏，玩家通过身体姿态控制吃豆人移动，完成吃豆与计分；同时项目保留“检测器”页面用于模型加载、摄像头与检测参数的管理与调试，可用于健身互动与教学演示。

### 项目亮点

- 姿态估计驱动的吃豆人玩法，支持倒计时、计分与多轮游戏
- 实时摄像头接入，支持自动全屏与镜像显示
- 模型加载与缓存提示，状态与异常反馈清晰
- “检测器”页面用于算法切换与参数调试
- Web 与移动端（Capacitor）一套代码运行

### 快速开始

#### 环境要求

- Node.js 16+
- npm 或 yarn

#### 安装依赖

```bash
npm install
```

#### 本地运行

```bash
npm run dev
```

访问 `http://localhost:5173`

### 玩法说明（吃豆人页面）

1. 首次进入会自动加载姿态估计模型
2. 点击“开始”，允许摄像头权限
3. 通过身体移动控制吃豆人，吃完一组豆子进入下一组
4. 完成所有组后显示成绩与用时，可点击画面或按空格开始下一轮

### 页面说明

- 吃豆人：姿态估计游戏主页面，包含摄像头、计分与全屏
- 检测器：模型/摄像头控制台，用于切换算法与调参（先加载模型再开始）

### 项目示意图

![吃豆人页面](md-img/pacman-page.png)
![吃豆人摄像头视图](md-img/pacman-camera.png)
![检测器页面](md-img/detector-page.png)

### 项目结构

```
src/
├── algorithms/              # 算法实现与工厂
├── components/              # 复用组件
├── layouts/                 # 布局
├── services/                # 摄像头与检测服务
├── stores/                  # Pinia 状态管理
├── views/                   # 页面（含吃豆人/检测器）
├── App.vue
└── main.ts
```

### 常用命令

```bash
# 启动开发服务器
npm run dev

# 构建 Web 版本
npm run build

# Capacitor 同步（移动端）
npm run cap:sync
```

### 技术栈

- Vue 3 + Vite
- TypeScript
- Ant Design Vue
- Pinia
- MediaPipe Pose / 姿态估计推理
- Capacitor（移动端封装）

### 文档

- `docs/PROJECT_SUMMARY.md`
- `docs/GETTING_STARTED.md`
- `docs/DEPLOYMENT.md`
- `docs/ALGORITHM_GUIDE.md`

### 许可证

MIT
