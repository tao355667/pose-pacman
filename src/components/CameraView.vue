<template>
  <div class="camera-view">
    <video
      ref="videoElement"
      class="camera-video"
      playsinline
      autoplay
      muted
    ></video>
    <canvas
      ref="canvasElement"
      class="detection-canvas"
    ></canvas>
    
    <!-- Loading overlay -->
    <div v-if="showLoadingOverlay" class="loading-overlay" @click="forceHideLoading">
      <div class="loading-spinner"></div>
      <p>{{ t('camera.waiting') }}</p>
      <p class="debug-info">Debug: isVideoReady={{ isVideoReady }}, isInitialized={{ cameraStore.isInitialized }}, isRunning={{ cameraStore.isRunning }}</p>
      <p class="debug-hint">{{ t('debug.clickToHide') }}</p>
    </div>
    
    <!-- 初始提示 -->
    <div v-if="!cameraStore.isInitialized" class="initial-prompt">
      <p class="prompt-text">{{ t('camera.clickToStart') }}</p>
      <p class="prompt-hint">{{ t('camera.initFirst') }}</p>
    </div>
    
    <div class="overlay-info">
      <div class="info-item">
        <span class="label">FPS:</span>
        <span class="value">{{ fps }}</span>
      </div>
      <div class="info-item">
        <span class="label">{{ t('stats.detections') }}:</span>
        <span class="value">{{ detectionCount }}</span>
      </div>
      <div class="info-item">
        <span class="label">{{ t('stats.processing') }}:</span>
        <span class="value">{{ processingTime.toFixed(2) }}ms</span>
      </div>
    </div>
    
    <!-- 调试面板 -->
    <div v-if="cameraStore.showDebug" class="debug-panel">
      <div class="debug-title">{{ t('debug.title') }}</div>
      <div class="debug-row">
        <span class="debug-label">{{ t('debug.videoReady') }}</span>
        <span :class="['debug-value', isVideoReady ? 'success' : 'error']">{{ isVideoReady }}</span>
      </div>
      <div class="debug-row">
        <span class="debug-label">{{ t('debug.cameraInit') }}</span>
        <span :class="['debug-value', cameraStore.isInitialized ? 'success' : 'error']">{{ cameraStore.isInitialized }}</span>
      </div>
      <div class="debug-row">
        <span class="debug-label">{{ t('debug.cameraRunning') }}</span>
        <span :class="['debug-value', cameraStore.isRunning ? 'success' : 'error']">{{ cameraStore.isRunning }}</span>
      </div>
      <div class="debug-row">
        <span class="debug-label">{{ t('debug.videoPlaying') }}</span>
        <span :class="['debug-value', !videoElement?.paused ? 'success' : 'error']">{{ !videoElement?.paused }}</span>
      </div>
      <div class="debug-row">
        <span class="debug-label">{{ t('debug.videoReadyState') }}</span>
        <span class="debug-value">{{ videoElement?.readyState || 0 }}</span>
      </div>
      <div class="debug-row">
        <span class="debug-label">{{ t('debug.videoSize') }}</span>
        <span class="debug-value">{{ videoElement?.videoWidth || 0 }}x{{ videoElement?.videoHeight || 0 }}</span>
      </div>
      <div class="debug-row">
        <span class="debug-label">{{ t('debug.hasStream') }}</span>
        <span :class="['debug-value', videoElement?.srcObject ? 'success' : 'error']">{{ !!videoElement?.srcObject }}</span>
      </div>
      <div class="debug-row">
        <span class="debug-label">{{ t('debug.showLoading') }}</span>
        <span :class="['debug-value', showLoadingOverlay ? 'warning' : 'success']">{{ showLoadingOverlay }}</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { useDetectionStore } from '@/stores/detectionStore';
import { useCameraStore } from '@/stores/cameraStore';
import { Capacitor } from '@capacitor/core';

const { t } = useI18n();
const videoElement = ref<HTMLVideoElement>();
const canvasElement = ref<HTMLCanvasElement>();
const detectionStore = useDetectionStore();
const cameraStore = useCameraStore();
const isVideoReady = ref(false);

const fps = computed(() => detectionStore.fps);
const detectionCount = computed(() => detectionStore.detectionCount);
const processingTime = computed(() => detectionStore.processingTime);

// 计算是否显示loading overlay
const showLoadingOverlay = computed(() => {
  const shouldShow = !isVideoReady.value && cameraStore.isInitialized && cameraStore.isRunning;
  console.log('showLoadingOverlay计算:', {
    isVideoReady: isVideoReady.value,
    isInitialized: cameraStore.isInitialized,
    isRunning: cameraStore.isRunning,
    result: shouldShow
  });
  return shouldShow;
});

// 强制隐藏loading（用于调试）
const forceHideLoading = () => {
  console.log('🔧 强制隐藏loading overlay');
  console.log('  - 当前isVideoReady:', isVideoReady.value);
  isVideoReady.value = true;
  console.log('  - 设置后isVideoReady:', isVideoReady.value);
  
  // 检查video实际状态
  if (videoElement.value) {
    console.log('  - Video实际状态:', {
      paused: videoElement.value.paused,
      readyState: videoElement.value.readyState,
      videoWidth: videoElement.value.videoWidth,
      videoHeight: videoElement.value.videoHeight
    });
  }
};

onMounted(() => {
  console.log('=== CameraView组件已挂载 ===');
  // 监听全屏请求：仅让视频容器进入全屏
  const onRequestFullscreen = async () => {
    const container = document.querySelector('.camera-view') as HTMLElement | null;
    if (!container) return;
    try {
      if (!document.fullscreenElement) {
        await (container as any).requestFullscreen({ navigationUI: 'hide' } as any);
        // 隐藏安卓状态栏
        if (Capacitor.getPlatform() === 'android' && (window as any).CapacitorStatusBar) {
          try {
            (window as any).CapacitorStatusBar.hide()
          } catch (e) {
            console.warn('Failed to hide status bar:', e)
          }
        }
        if (Capacitor.getPlatform() === 'android' && (screen as any).orientation?.lock) {
          try { await (screen as any).orientation.lock('portrait-primary'); } catch {}
        }
      } else if (document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch (e) {
      console.warn('CameraView fullscreen request failed:', e);
    }
  };
  const onFsChange = () => {
    if (!document.fullscreenElement) {
      // 显示安卓状态栏
      if (Capacitor.getPlatform() === 'android' && (window as any).CapacitorStatusBar) {
        try {
          (window as any).CapacitorStatusBar.show()
        } catch (e) {
          console.warn('Failed to show status bar:', e)
        }
      }
      if (Capacitor.getPlatform() === 'android' && (screen as any).orientation?.unlock) {
        try { (screen as any).orientation.unlock(); } catch {}
      }
    }
  };
  window.addEventListener('app:request-video-fullscreen', onRequestFullscreen);
  document.addEventListener('fullscreenchange', onFsChange);
  
  // 监听视频播放事件
  if (videoElement.value) {
    console.log('✓ Video元素已获取');
    
    // 多个事件都尝试设置ready状态
    videoElement.value.addEventListener('playing', () => {
      console.log('📹 Video playing event fired');
      console.log('  - videoWidth:', videoElement.value?.videoWidth);
      console.log('  - videoHeight:', videoElement.value?.videoHeight);
      console.log('  - paused:', videoElement.value?.paused);
      console.log('  - readyState:', videoElement.value?.readyState);
      isVideoReady.value = true;
    });
    
    videoElement.value.addEventListener('play', () => {
      console.log('▶️ Video play event fired');
      isVideoReady.value = true;
    });
    
    videoElement.value.addEventListener('canplay', () => {
      console.log('✅ Video canplay event fired');
      isVideoReady.value = true;
    });
    
    videoElement.value.addEventListener('loadedmetadata', () => {
      console.log('📊 Video metadata loaded');
      console.log('  - 分辨率:', videoElement.value?.videoWidth, 'x', videoElement.value?.videoHeight);
      // 如果已经在播放，立即设置ready
      if (videoElement.value && !videoElement.value.paused) {
        console.log('  - 视频已在播放，设置ready=true');
        isVideoReady.value = true;
      }
    });
    
    videoElement.value.addEventListener('loadeddata', () => {
      console.log('💾 Video data loaded');
      // 如果已经在播放，立即设置ready
      if (videoElement.value && !videoElement.value.paused) {
        console.log('  - 视频已在播放，设置ready=true');
        isVideoReady.value = true;
      }
    });
  } else {
    console.log('✗ Video元素未找到');
  }
  
  // 安卓返回键处理：全屏时优先退出全屏
  if (Capacitor.getPlatform() === 'android' && (window as any).CapacitorApp) {
    const CapApp = (window as any).CapacitorApp
    CapApp.addListener('backButton', async () => {
      if (document.fullscreenElement) {
        await document.exitFullscreen()
      }
      // 否则允许默认返回行为
    })
  }
  
  onUnmounted(() => {
    window.removeEventListener('app:request-video-fullscreen', onRequestFullscreen);
    document.removeEventListener('fullscreenchange', onFsChange);
  });
});

// 监听摄像头运行状态变化
watch(() => cameraStore.isRunning, (isRunning, oldValue) => {
  console.log('📷 Camera isRunning changed:', oldValue, '->', isRunning);
  if (!isRunning) {
    console.log('  - 摄像头停止，重置isVideoReady');
    isVideoReady.value = false;
  } else {
    console.log('  - 摄像头启动，检查video状态...');
    // 摄像头启动时，多次检查video状态（因为可能需要一些时间才ready）
    const checkVideoReady = (attempt = 1, maxAttempts = 10) => {
      if (videoElement.value) {
        const videoInfo = {
          paused: videoElement.value.paused,
          readyState: videoElement.value.readyState,
          videoWidth: videoElement.value.videoWidth,
          videoHeight: videoElement.value.videoHeight,
          srcObject: !!videoElement.value.srcObject
        };
        console.log(`  - [尝试 ${attempt}/${maxAttempts}] Video状态:`, videoInfo);
        
        // 如果video正在播放且有尺寸，认为已准备好
        if (!videoElement.value.paused && 
            videoElement.value.readyState >= 2 &&
            videoElement.value.videoWidth > 0) {
          console.log('  - ✅ Video准备好了，设置isVideoReady=true');
          isVideoReady.value = true;
        } else if (attempt < maxAttempts) {
          console.log('  - ⏳ Video还没准备好，等待重试...');
          setTimeout(() => checkVideoReady(attempt + 1, maxAttempts), 200);
        } else {
          console.log('  - ⚠️ 达到最大尝试次数，强制设置ready=true');
          isVideoReady.value = true;
        }
      } else {
        console.log(`  - [尝试 ${attempt}/${maxAttempts}] videoElement不存在`);
        if (attempt < maxAttempts) {
          setTimeout(() => checkVideoReady(attempt + 1, maxAttempts), 200);
        }
      }
    };
    
    // 延迟一点开始检查
    setTimeout(() => checkVideoReady(), 100);
  }
});

// 监听检测结果变化，自动绘制
watch(() => detectionStore.detections, () => {
  drawDetections();
}, { deep: true });

function drawDetections() {
  if (!canvasElement.value || !videoElement.value) {
    console.log('⚠️ 无法绘制: canvas 或 video 不存在');
    return;
  }

  const ctx = canvasElement.value.getContext('2d');
  if (!ctx) {
    console.log('⚠️ 无法获取 canvas context');
    return;
  }

  canvasElement.value.width = videoElement.value.videoWidth;
  canvasElement.value.height = videoElement.value.videoHeight;

  // 清空画布
  ctx.clearRect(0, 0, canvasElement.value.width, canvasElement.value.height);

  console.log('🎨 绘制', detectionStore.detections.length, '个检测框');

  // 绘制检测框
  detectionStore.detections.forEach((detection, index) => {
    const { bbox, class: label, confidence, keypoints, faceLandmarks } = detection;
    
    // 调试日志
    if (index === 0 && keypoints) {
      console.log('🔍 第一个检测对象的关键点:', {
        count: keypoints.length,
        sample: keypoints.slice(0, 3),
        hasScore: keypoints[0]?.score !== undefined
      });
    }

    // 设置颜色
    ctx.strokeStyle = '#00FF00';
    ctx.lineWidth = 2;

    // 绘制矩形
    ctx.strokeRect(bbox.x, bbox.y, bbox.width, bbox.height);

    // 绘制标签
    ctx.fillStyle = '#00FF00';
    ctx.font = 'bold 16px Arial';
    const text = `${label} ${(confidence * 100).toFixed(1)}%`;
    const textMetrics = ctx.measureText(text);
    const textHeight = 18;

    ctx.fillRect(
      bbox.x,
      bbox.y - textHeight - 4,
      textMetrics.width + 8,
      textHeight + 4
    );

    ctx.fillStyle = '#000000';
    ctx.fillText(text, bbox.x + 4, bbox.y - 8);

    // 如果有人脸特征点数据，绘制人脸网格
    if (faceLandmarks) {
      // 绘制轮廓
      if (faceLandmarks.silhouette && faceLandmarks.silhouette.length > 0) {
        ctx.strokeStyle = '#FFD700';
        ctx.lineWidth = 2;
        ctx.beginPath();
        faceLandmarks.silhouette.forEach((pt, i) => {
          if (i === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        });
        ctx.closePath();
        ctx.stroke();
      }

      // 绘制眉毛
      const drawCurve = (points: Array<{x: number, y: number}>, color: string) => {
        if (points && points.length > 0) {
          ctx.strokeStyle = color;
          ctx.lineWidth = 2;
          ctx.beginPath();
          points.forEach((pt, i) => {
            if (i === 0) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          });
          ctx.stroke();
        }
      };

      drawCurve(faceLandmarks.leftEyebrow || [], '#FF69B4');
      drawCurve(faceLandmarks.rightEyebrow || [], '#FF69B4');

      // 绘制眼睛
      const drawClosedCurve = (points: Array<{x: number, y: number}>, color: string) => {
        if (points && points.length > 0) {
          ctx.strokeStyle = color;
          ctx.lineWidth = 2;
          ctx.beginPath();
          points.forEach((pt, i) => {
            if (i === 0) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          });
          ctx.closePath();
          ctx.stroke();
        }
      };

      drawClosedCurve(faceLandmarks.leftEye || [], '#00FFFF');
      drawClosedCurve(faceLandmarks.rightEye || [], '#00FFFF');

      // 绘制嘴唇
      drawClosedCurve(faceLandmarks.lips || [], '#FF1493');

      // 绘制鼻子
      drawCurve(faceLandmarks.nose || [], '#ADFF2F');

      // 绘制所有特征点（可选，小点）
      if (keypoints && keypoints.length > 0) {
        keypoints.forEach((kp) => {
          ctx.beginPath();
          ctx.arc(kp.x, kp.y, 1, 0, 2 * Math.PI);
          ctx.fillStyle = 'rgba(255, 0, 0, 0.3)';
          ctx.fill();
        });
      }
    }
    // 如果有关键点数据（姿态估计），绘制关键点和骨架
    else if (keypoints && keypoints.length > 0) {
      // 绘制关键点
      keypoints.forEach((kp) => {
        if (kp.score > 0.3) {
          ctx.beginPath();
          ctx.arc(kp.x, kp.y, 4, 0, 2 * Math.PI);
          ctx.fillStyle = '#FF0000';
          ctx.fill();
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      });

      // 绘制骨架连接（支持MoveNet 17点和MediaPipe Pose 33点）
      const connections = [
        // 面部
        ['nose', 'left_eye'], ['nose', 'right_eye'],
        ['left_eye', 'left_ear'], ['right_eye', 'right_ear'],
        // 上身
        ['left_shoulder', 'right_shoulder'],
        ['left_shoulder', 'left_elbow'], ['left_elbow', 'left_wrist'],
        ['right_shoulder', 'right_elbow'], ['right_elbow', 'right_wrist'],
        // 躯干
        ['left_shoulder', 'left_hip'], ['right_shoulder', 'right_hip'],
        ['left_hip', 'right_hip'],
        // 腿部
        ['left_hip', 'left_knee'], ['left_knee', 'left_ankle'],
        ['right_hip', 'right_knee'], ['right_knee', 'right_ankle'],
        // MediaPipe Pose额外的连接（手指和脚趾）
        ['left_wrist', 'left_pinky'], ['left_wrist', 'left_index'],
        ['left_pinky', 'left_index'],
        ['right_wrist', 'right_pinky'], ['right_wrist', 'right_index'],
        ['right_pinky', 'right_index'],
        ['left_ankle', 'left_heel'], ['left_heel', 'left_foot_index'],
        ['left_ankle', 'left_foot_index'],
        ['right_ankle', 'right_heel'], ['right_heel', 'right_foot_index'],
        ['right_ankle', 'right_foot_index'],
      ];

      connections.forEach(([from, to]) => {
        const fromKp = keypoints.find(kp => kp.name === from);
        const toKp = keypoints.find(kp => kp.name === to);
        
        if (fromKp && toKp && fromKp.score > 0.3 && toKp.score > 0.3) {
          ctx.beginPath();
          ctx.moveTo(fromKp.x, fromKp.y);
          ctx.lineTo(toKp.x, toKp.y);
          ctx.strokeStyle = '#00FFFF';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      });
    }
  });
}

// 清除画布
function clearCanvas() {
  if (!canvasElement.value) return;
  
  const ctx = canvasElement.value.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, canvasElement.value.width, canvasElement.value.height);
    console.log('🧹 画布已清除');
  }
}

// 暴露方法
defineExpose({
  videoElement,
  canvasElement,
  drawDetections,
  forceHideLoading,
  isVideoReady,
  clearCanvas
});
</script>

<style scoped>
.camera-view {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  background: #000;
  border-radius: 8px;
  overflow: hidden;
}

.camera-video {
  position: absolute;
  width: 100%;
  height: 100%;
  object-fit: cover;
  background: #000;
  z-index: 1;
  top: 0;
  left: 0;
}

.loading-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.8);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  z-index: 10;
}

.loading-spinner {
  width: 50px;
  height: 50px;
  border: 4px solid rgba(255, 255, 255, 0.3);
  border-top-color: #00ff00;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.debug-hint {
  font-size: 10px;
  color: #ffeb3b;
  margin-top: 5px;
  cursor: pointer;
  text-decoration: underline;
}

.loading-overlay p {
  color: #fff;
  margin-top: 20px;
  font-size: 14px;
}

.debug-info {
  font-size: 10px;
  color: #aaa;
  margin-top: 10px;
}

.initial-prompt {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.6);
  z-index: 3;
}

.prompt-icon {
  font-size: 64px;
  margin-bottom: 20px;
  animation: pulse 2s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% { transform: scale(1); opacity: 0.8; }
  50% { transform: scale(1.1); opacity: 1; }
}

.prompt-text {
  color: #fff;
  font-size: 18px;
  font-weight: 600;
  margin: 0 0 10px 0;
}

.prompt-hint {
  color: #aaa;
  font-size: 14px;
  margin: 0;
}

.detection-canvas {
  position: absolute;
  width: 100%;
  height: 100%;
  top: 0;
  left: 0;
  z-index: 2;
  pointer-events: none;
}

.overlay-info {
  position: absolute;
  top: 10px;
  right: 10px;
  z-index: 15;
  background: rgba(0, 0, 0, 0.7);
  color: #00ff00;
  padding: 10px 15px;
  border-radius: 6px;
  font-family: monospace;
  font-size: 12px;
}

.info-item {
  margin: 4px 0;
  display: flex;
  justify-content: space-between;
  gap: 10px;
}

.label {
  font-weight: bold;
  color: #aaa;
}

.value {
  color: #00ff00;
  font-weight: bold;
}

.debug-panel {
  position: absolute;
  bottom: 10px;
  left: 10px;
  background: rgba(0, 0, 0, 0.85);
  color: #fff;
  padding: 10px;
  border-radius: 6px;
  font-family: monospace;
  font-size: 11px;
  z-index: 15;
  max-width: 280px;
}

.debug-title {
  font-weight: bold;
  color: #00bcd4;
  margin-bottom: 8px;
  border-bottom: 1px solid #444;
  padding-bottom: 4px;
}

.debug-row {
  display: flex;
  justify-content: space-between;
  margin: 3px 0;
  gap: 10px;
}

.debug-label {
  color: #aaa;
  flex-shrink: 0;
}

.debug-value {
  color: #fff;
  font-weight: bold;
  text-align: right;
}

.debug-value.success {
  color: #4caf50;
}

.debug-value.error {
  color: #f44336;
}

.debug-value.warning {
  color: #ff9800;
}
</style>
