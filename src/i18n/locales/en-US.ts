export default {
  // Page title
  app: {
    title: 'pose-pacman',
    subtitle: 'Pose-estimation Pacman game',
    allRightsReserved: 'All rights reserved',
    fullscreen: 'Fullscreen',
    exitFullscreen: 'Exit Fullscreen',
  },

  // Menu
  menu: {
    detector: 'Detector',
    pacman: 'Pac-Man',
    settings: 'Settings',
    about: 'About',
  },

  // User
  user: {
    profile: 'Profile',
    logout: 'Logout',
  },
  
  // Algorithm related
  algorithm: {
    title: 'Algorithm',
    cached: 'Cached',
    loaded: 'Loaded',
    notLoaded: 'Not Loaded',
    cachedTitle: 'Model cached locally',
    loadedTitle: 'Model loaded',
    notLoadedTitle: 'Model not loaded',
    yolo: 'YOLO (COCO-SSD)',
    mediapipePose: 'MediaPipe (Pose-33pts)',
    faceMesh: 'FaceMesh (Face Landmarks)',
    initialize: 'Initialize',
    reinitialize: 'Re-initialize',
    loading: 'Loading...',
    autoLoad: 'Auto-load model on start',
  },
  
  // Camera control
  camera: {
    title: 'Camera Control',
    select: 'Select Camera:',
    defaultName: 'Camera',
    start: 'Start',
    stop: 'Stop',
    pause: 'Pause',
    resume: 'Resume',
    frameRate: 'Frame Rate',
    fps: 'FPS',
    waiting: 'Waiting for camera...',
    clickToStart: 'Click Start button to enable camera',
    initFirst: 'Please click Initialize to load AI model first',
  },
  
  // Detection settings
  detection: {
    title: 'Detection Settings',
    confidenceThreshold: 'Confidence Threshold',
    maxDetections: 'Max Detections',
    showDebug: 'Show Debug Info',
  },
  
  // Info panel
  info: {
    currentModel: 'Current Model:',
    algorithmStatus: 'Algorithm Status:',
    cameraStatus: 'Camera Status:',
    error: 'Error:',
  },
  
  // Status
  status: {
    initialized: 'Initialized',
    idle: 'Idle',
    error: 'Error',
    running: 'Running',
    ready: 'Ready',
  },
  
  // Statistics
  stats: {
    totalDetections: 'Total Detections',
    averageConfidence: 'Average Confidence',
    processingTime: 'Processing Time',
    detections: 'Detections',
    processing: 'Processing',
  },
  
  // Debug panel
  debug: {
    title: 'Debug Info',
    videoReady: 'Video Ready:',
    cameraInit: 'Camera Init:',
    cameraRunning: 'Camera Running:',
    videoPlaying: 'Video Playing:',
    videoReadyState: 'Video Ready State:',
    videoSize: 'Video Size:',
    hasStream: 'Has Stream:',
    showLoading: 'Show Loading:',
    clickToHide: 'Click here to force hide',
  },
  
  // Language
  language: {
    title: 'Language',
    zh: '中文',
    en: 'English',
  },
  
  // Toast messages
  toast: {
    switchingCamera: 'Switching camera...',
    switchCameraFailed: 'Failed to switch camera',
    autoLoadingModel: 'Auto-loading model...',
    modelLoadFailed: 'Model load failed, please initialize manually',
    pleaseInitFirst: 'Please click Initialize to load AI model first',
    startingCamera: 'Starting camera...',
    cameraStopped: 'Camera stopped',
    cameraStarted: 'Camera started, detection running!',
    videoResumed: 'Video resumed',
    videoPaused: 'Video paused',
    modelSwitched: 'Model switched, detection restarted!',
  },

  // Pacman game
  pacman: {
    description: 'Classic Pac-Man Game',
    start: 'Start Game',
    pause: 'Pause',
    resume: 'Resume',
    reset: 'Reset',
    score: 'Score',
    level: 'Level',
    lives: 'Lives',
    instructions: 'Instructions',
    moveKeys: 'Arrow keys to move',
    eatDots: 'Eat all the dots',
    avoidGhosts: 'Avoid the ghosts',
    gameOver: 'Game Over!',
  },
};
