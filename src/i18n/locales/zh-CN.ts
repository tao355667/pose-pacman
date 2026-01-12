export default {
  // 页面标题
  app: {
    title: 'pose-pacman',
    subtitle: '智能视觉检测',
    allRightsReserved: '版权所有',
    fullscreen: '全屏',
    exitFullscreen: '退出全屏',
  },

  // 菜单
  menu: {
    detector: '检测器',
    pacman: '吃豆人',
    settings: '设置',
    about: '关于',
  },

  // 用户
  user: {
    profile: '个人资料',
    logout: '登出',
  },
  
  // 算法相关
  algorithm: {
    title: '算法',
    cached: '已缓存',
    loaded: '已加载',
    notLoaded: '未加载',
    cachedTitle: '模型已缓存到本地',
    loadedTitle: '模型已加载',
    notLoadedTitle: '模型未加载',
    yolo: 'YOLO (COCO-SSD)',
    mediapipePose: 'MediaPipe (姿态估计-33点)',
    faceMesh: 'FaceMesh (人脸特征点)',
    initialize: '初始化',
    reinitialize: '重新初始化',
    loading: '加载中...',
    autoLoad: '启动时自动加载模型',
  },
  
  // 摄像头控制
  camera: {
    title: '摄像头控制',
    select: '选择摄像头:',
    defaultName: '摄像头',
    start: '开始',
    stop: '停止',
    pause: '暂停',
    resume: '恢复',
    frameRate: '帧率',
    fps: 'FPS',
    waiting: '等待摄像头...',
    clickToStart: '点击 Start 按钮启动摄像头',
    initFirst: '需要先点击 Initialize 初始化AI模型',
  },
  
  // 检测设置
  detection: {
    title: '检测设置',
    confidenceThreshold: '置信度阈值',
    maxDetections: '最大检测数',
    showDebug: '显示调试信息',
  },
  
  // 信息面板
  info: {
    currentModel: '当前模型:',
    algorithmStatus: '算法状态:',
    cameraStatus: '摄像头状态:',
    error: '错误:',
  },
  
  // 状态
  status: {
    initialized: '已初始化',
    idle: '空闲',
    error: '错误',
    running: '运行中',
    ready: '就绪',
  },
  
  // 统计信息
  stats: {
    totalDetections: '检测总数',
    averageConfidence: '平均置信度',
    processingTime: '处理时间',
    detections: '检测数',
    processing: '处理中',
  },
  
  // 调试面板
  debug: {
    title: '调试信息',
    videoReady: '视频就绪:',
    cameraInit: '摄像头初始化:',
    cameraRunning: '摄像头运行:',
    videoPlaying: '视频播放:',
    videoReadyState: '视频就绪状态:',
    videoSize: '视频尺寸:',
    hasStream: '有视频流:',
    showLoading: '显示加载:',
    clickToHide: '点击此处强制隐藏',
  },
  
  // 语言
  language: {
    title: '语言',
    zh: '中文',
    en: 'English',
  },
  
  // Toast 消息
  toast: {
    switchingCamera: '正在切换摄像头...',
    switchCameraFailed: '切换摄像头失败',
    autoLoadingModel: '正在自动加载模型...',
    modelLoadFailed: '模型加载失败，请手动初始化',
    pleaseInitFirst: '请先点击 Initialize 初始化AI模型',
    startingCamera: '正在启动摄像头...',
    cameraStopped: '摄像头已停止',
    cameraStarted: '摄像头已启动，开始检测！',
    videoResumed: '视频已恢复',
    videoPaused: '视频已暂停',
    modelSwitched: '模型切换完成，已重新开始检测！',
  },

  // 吃豆人游戏
  pacman: {
    description: '经典吃豆人游戏',
    start: '开始游戏',
    pause: '暂停',
    resume: '继续',
    reset: '重新开始',
    score: '得分',
    level: '关卡',
    lives: '生命',
    instructions: '游戏说明',
    moveKeys: '方向键移动',
    eatDots: '吃掉所有豆子',
    avoidGhosts: '躲避幽灵',
    gameOver: '游戏结束！',
  },
};
