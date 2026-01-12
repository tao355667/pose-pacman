<template>
  <div class="detector-app">
    <div class="app-main">
      <div class="layout-container">
        <div class="camera-section">
          <CameraView ref="cameraViewRef" />
        </div>
        <div class="controls-section">
          <ControlsPanel 
            @initialize-algorithm="handleInitializeAlgorithm"
            @toggle-camera="handleToggleCamera"
            @toggle-pause="handleTogglePause"
            @update-frame-rate="handleUpdateFrameRate"
            @update-config="handleUpdateConfig"
            @camera-change="handleCameraChange"
          />
        </div>
      </div>

      <div class="stats-section">
        <div class="stat-card">
          <span class="stat-label">{{ t('stats.totalDetections') }}</span>
          <span class="stat-value">{{ detectionStore.frameCount }}</span>
        </div>
        <div class="stat-card">
          <span class="stat-label">{{ t('stats.averageConfidence') }}</span>
          <span class="stat-value">{{ (detectionStore.averageConfidence * 100).toFixed(1) }}%</span>
        </div>
        <div class="stat-card">
          <span class="stat-label">{{ t('stats.processingTime') }}</span>
          <span class="stat-value">{{ detectionStore.processingTime.toFixed(2) }}ms</span>
        </div>
      </div>
      </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import CameraView from '@/components/CameraView.vue';
import ControlsPanel from '@/components/ControlsPanel.vue';
import { useDetectionStore } from '@/stores/detectionStore';
import { useCameraStore } from '@/stores/cameraStore';
import { useAlgorithmStore } from '@/stores/algorithmStore';
import { CameraService, AIDetectionService } from '@/services';
import { useToast } from '@/composables/useToast';

const { t } = useI18n();
const cameraViewRef = ref();
const detectionStore = useDetectionStore();
const cameraStore = useCameraStore();
const algorithmStore = useAlgorithmStore();
const toast = useToast();

const cameraService = new CameraService();
const aiDetectionService = new AIDetectionService();
let detectionInterval: ReturnType<typeof setTimeout> | null = null;

onMounted(async () => {
  try {
    // Web端不需要预先检查权限，等用户点击Start时再请求
    console.log('DetectorView mounted');
    
    // 加载可用的摄像头列表
    await loadAvailableCameras();
    
    // 检查模型是否已缓存
    await algorithmStore.checkModelCache();
  } catch (error) {
    console.error('Failed to mount:', error);
    cameraStore.setError(error instanceof Error ? error.message : 'Failed to mount');
  }
});

// 加载可用的摄像头列表
async function loadAvailableCameras() {
  try {
    const cameras = await cameraService.getAvailableCameras();
    cameraStore.setAvailableCameras(cameras);
    console.log(`找到 ${cameras.length} 个摄像头:`, cameras.map((c: MediaDeviceInfo) => c.label));
    
    // 自动选择第一个摄像头
    if (cameras.length > 0 && !cameraStore.selectedCameraId) {
      const firstCamera = cameras[0];
      if (firstCamera) {
        cameraStore.setSelectedCamera(firstCamera.deviceId);
        console.log('自动选择摄像头:', firstCamera.label);
      }
    }
  } catch (error) {
    console.error('加载摄像头列表失败:', error);
  }
}

// 切换摄像头
async function handleCameraChange() {
  try {
    toast.info('正在切换摄像头...', 2000);
    
    const wasRunning = cameraStore.isRunning;
    
    // 如果摄像头正在运行，先停止
    if (wasRunning) {
      cameraService.stop();
      cameraStore.setRunning(false);
    }
    
    // 无论是否运行，都需要释放旧的摄像头资源
    await cameraService.dispose();
    cameraStore.setInitialized(false);
    
    // 等待一下让设备释放
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // 如果之前在运行，重新启动
    if (wasRunning) {
      await handleToggleCamera();
    }
  } catch (error) {
    console.error('切换摄像头失败:', error);
    toast.error('切换摄像头失败', 3000);
  }
}

// 初始化算法
async function handleInitializeAlgorithm() {
  try {
    algorithmStore.setLoading(true);
    algorithmStore.setError(null);

    // 如果摄像头正在运行，先停止检测
    const wasRunning = cameraStore.isRunning;
    if (wasRunning) {
      console.log('⏸️ 停止当前检测以初始化新模型...');
      cameraService.stop();
      cameraStore.setRunning(false);
    }

    // 释放旧算法资源
    if (aiDetectionService.isInitialized()) {
      console.log('🗑️ 释放旧算法资源...');
      await aiDetectionService.dispose();
    }

    // 初始化新算法
    await aiDetectionService.initialize(algorithmStore.currentAlgorithm, {
      deviceType: 'auto',
      options: algorithmStore.config,
    });

    const info = aiDetectionService.getCurrentAlgorithmInfo();
    algorithmStore.setModelInfo(info?.modelInfo || null);
    console.log('Algorithm initialized successfully');
    
    // 如果之前在运行，重新启动检测
    if (wasRunning) {
      console.log('🔄 重新启动检测...');
      await new Promise(resolve => setTimeout(resolve, 300));
      cameraStore.setRunning(true);
      toast.success('模型切换完成，已重新开始检测！', 3000);
    }
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : 'Failed to initialize algorithm';
    algorithmStore.setError(errorMsg);
    console.error(errorMsg);
  } finally {
    algorithmStore.setLoading(false);
  }
}

// 切换摄像头
async function handleToggleCamera() {
  try {
    cameraStore.setError(null);

    if (cameraStore.isRunning) {
      // 停止检测和释放摄像头资源
      cameraService.stop();
      await cameraService.dispose();
      cameraStore.setRunning(false);
      cameraStore.setInitialized(false); // 重置初始化状态，下次需要重新初始化
      cameraStore.isPaused = false; // 重置暂停状态
      
      // 清除检测结果和画布
      detectionStore.clearDetections();
      cameraViewRef.value?.clearCanvas();
      
      toast.info('摄像头已停止', 2000);
    } else {
      // 检查是否已初始化算法，以及当前加载的算法是否与用户选择的一致
      const needsReload = !aiDetectionService.isInitialized() || 
        aiDetectionService.getCurrentAlgorithmName() !== algorithmStore.currentAlgorithm;
      
      if (needsReload) {
        // 如果开启了自动加载，则自动初始化模型
        if (algorithmStore.autoLoad) {
          toast.info('正在自动加载模型...', 2000);
          try {
            await handleInitializeAlgorithm();
          } catch (error) {
            toast.error('模型加载失败，请手动初始化', 3000);
            return;
          }
        } else {
          toast.warning('请先点击 Initialize 初始化AI模型', 3000);
          return;
        }
      }

      toast.info('正在启动摄像头...', 2000);
      
      if (!cameraStore.isInitialized) {
        const videoElement = cameraViewRef.value?.videoElement;
        if (!videoElement) {
          throw new Error('Video element not found');
        }

        const deviceId = cameraStore.selectedCameraId || undefined;
        await cameraService.initialize(videoElement, deviceId);
        cameraStore.setInitialized(true);
        
        // 更新视频分辨率信息
        cameraStore.setVideoResolution(videoElement.videoWidth, videoElement.videoHeight);
      }

      // 不要在这里调用 cameraService.start()，让 watch 自动触发 startDetection()
      // cameraService.start();
      cameraStore.setRunning(true);
      toast.success('摄像头已启动，开始检测！', 2000);
    }
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : 'Failed to toggle camera';
    cameraStore.setError(errorMsg);
    console.error(errorMsg);
    // Toast已经在CameraService中显示了
  }
}

// 切换暂停/恢复
function handleTogglePause() {
  if (cameraStore.isPaused) {
    cameraService.resume();
    cameraStore.isPaused = false;
    toast.info('视频已恢复', 2000);
  } else {
    cameraService.pause();
    cameraStore.isPaused = true;
    toast.info('视频已暂停', 2000);
  }
}

// 更新帧率
function handleUpdateFrameRate() {
  cameraService.setFrameRate(cameraStore.frameRate);
}

// 更新配置
function handleUpdateConfig() {
  if (aiDetectionService.isInitialized()) {
    aiDetectionService.updateConfig(algorithmStore.config);
  }
}

// 监听摄像头运行状态
watch(
  () => cameraStore.isRunning,
  async (isRunning) => {
    if (isRunning && aiDetectionService.isInitialized()) {
      startDetection();
    } else {
      stopDetection();
    }
  }
);

function startDetection() {
  if (detectionInterval) return;

  console.log('🚀 开始检测...');
  cameraService.start((frame: any) => {
    detectionStore.setProcessing(true);

    aiDetectionService
      .detect(frame)
      .then((output: any) => {
        console.log('✅ 检测完成:', output.detections?.length || 0, '个目标');
        detectionStore.updateDetections(output);
        cameraViewRef.value?.drawDetections();
      })
      .catch((error: any) => {
        console.error('❌ Detection error:', error);
        algorithmStore.setError(error instanceof Error ? error.message : 'Detection error');
      })
      .finally(() => {
        detectionStore.setProcessing(false);
      });
  });
}

function stopDetection() {
  cameraService.stop();
  if (detectionInterval) {
    clearInterval(detectionInterval);
    detectionInterval = null;
  }
}

onUnmounted(async () => {
  stopDetection();
  await cameraService.dispose();
  await aiDetectionService.dispose();
});
</script>

<style scoped>
.detector-app {
  min-height: 100vh;
  background: #ffffff;
  padding: 20px;
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
}

.app-header {
  text-align: center;
  color: white;
  margin-bottom: 30px;
}

.app-header h1 {
  margin: 0;
  font-size: 32px;
  font-weight: 700;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
}

.subtitle {
  margin: 8px 0 0 0;
  font-size: 14px;
  opacity: 0.9;
  font-weight: 300;
}

.app-main {
  max-width: 1400px;
  margin: 0 auto;
}

.layout-container {
  display: grid;
  grid-template-columns: 1fr 350px;
  gap: 20px;
  margin-bottom: 20px;
}

.camera-section {
  background: white;
  border-radius: 12px;
  padding: 15px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
}

.controls-section {
  background: white;
  border-radius: 12px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
  overflow: hidden;
}

.stats-section {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 15px;
}

.stat-card {
  background: white;
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}

.stat-label {
  font-size: 12px;
  color: #999;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.stat-value {
  font-size: 28px;
  font-weight: 700;
  color: #333;
  font-family: monospace;
}

/* 响应式设计 */
@media (max-width: 1024px) {
  .layout-container {
    grid-template-columns: 1fr;
  }

  .app-header h1 {
    font-size: 24px;
  }
}

@media (max-width: 768px) {
  .detector-app {
    padding: 10px;
  }

  .app-header {
    margin-bottom: 20px;
  }

  .app-header h1 {
    font-size: 20px;
  }

  .subtitle {
    font-size: 12px;
  }

  .stats-section {
    grid-template-columns: 1fr;
  }
}
</style>
