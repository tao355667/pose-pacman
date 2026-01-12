<template>
  <div class="controls-panel">
    <div class="control-group">
      <div class="group-header">
        <h3>{{ t('algorithm.title') }}</h3>
        <div class="model-status-badges">
          <span v-if="algorithmStore.isModelCached" class="status-badge cached" :title="t('algorithm.cachedTitle')">{{ t('algorithm.cached') }}</span>
          <span v-if="algorithmStore.modelInfo" class="status-badge loaded" :title="t('algorithm.loadedTitle')">{{ t('algorithm.loaded') }}</span>
          <span v-else class="status-badge not-loaded" :title="t('algorithm.notLoadedTitle')">{{ t('algorithm.notLoaded') }}</span>
        </div>
      </div>
      <a-select v-model:value="algorithmStore.currentAlgorithm" :disabled="isLoading" style="width: 100%; margin-bottom: 10px">
        <a-select-option value="yolo">{{ t('algorithm.yolo') }}</a-select-option>
        <a-select-option value="mediapipe-pose">{{ t('algorithm.mediapipePose') }}</a-select-option>
        <a-select-option value="face">{{ t('algorithm.faceMesh') }}</a-select-option>
      </a-select>
      <a-button
        @click="initializeAlgorithm"
        :disabled="isLoading || cameraStore.isRunning"
        type="primary"
        block
        style="margin-bottom: 12px"
      >
        {{ isLoading ? t('algorithm.loading') : (algorithmStore.modelInfo ? t('algorithm.reinitialize') : t('algorithm.initialize')) }}
      </a-button>
      <a-checkbox v-model:checked="algorithmStore.autoLoad" style="margin-bottom: 12px">
        {{ t('algorithm.autoLoad') }}
      </a-checkbox>
    </div>

    <div class="control-group">
      <h3>{{ t('camera.title') }}</h3>
      <div class="slider-group">
        <label>{{ t('camera.select') }}</label>
        <CameraPicker 
          :disabled="cameraStore.isRunning"
          style="width: 100%"
          @change="onCameraChange"
        />
      </div>
      <div style="display: flex; gap: 8px; margin-bottom: 12px">
        <a-button
          @click="toggleCamera"
          type="primary"
          :danger="cameraStore.isRunning"
          style="flex: 1;"
        >
          {{ cameraStore.isRunning ? t('camera.stop') : t('camera.start') }}
        </a-button>
        <a-button
          @click="togglePause"
          :disabled="!cameraStore.isRunning"
          style="flex: 1;"
        >
          {{ cameraStore.isPaused ? t('camera.resume') : t('camera.pause') }}
        </a-button>
      </div>
      <div class="slider-group">
        <label>{{ t('camera.frameRate') }}: {{ cameraStore.frameRate }} {{ t('camera.fps') }}</label>
        <a-slider
          v-model:value="cameraStore.frameRate"
          :min="1"
          :max="60"
          @change="updateFrameRate"
        />
      </div>
    </div>

    <div class="control-group">
      <h3>{{ t('detection.title') }}</h3>
      <div class="slider-group">
        <label>{{ t('detection.confidenceThreshold') }}: {{ (algorithmStore.config.confidenceThreshold * 100).toFixed(0) }}%</label>
        <a-slider
          v-model:value="algorithmStore.config.confidenceThreshold"
          :min="0"
          :max="1"
          :step="0.05"
          @change="updateConfig"
        />
      </div>
      <div class="slider-group">
        <label>{{ t('detection.maxDetections') }}: {{ algorithmStore.config.maxDetections }}</label>
        <a-slider
          v-model:value="algorithmStore.config.maxDetections"
          :min="1"
          :max="500"
          :step="10"
          @change="updateConfig"
        />
      </div>
      <a-checkbox v-model:checked="cameraStore.showDebug" style="margin-top: 12px">
        {{ t('detection.showDebug') }}
      </a-checkbox>
    </div>

    <div class="info-panel">
      <div class="info-row">
        <span class="info-label">{{ t('info.currentModel') }}</span>
        <span class="info-value model-name">{{ getModelName() }}</span>
      </div>
      <div class="info-row">
        <span class="info-label">{{ t('info.algorithmStatus') }}</span>
        <span :class="['info-value', algorithmStatus]">{{ t('status.' + algorithmStatus) }}</span>
      </div>
      <div class="info-row">
        <span class="info-label">{{ t('info.cameraStatus') }}</span>
        <span :class="['info-value', cameraStore.status]">{{ t('status.' + cameraStore.status) }}</span>
      </div>
      <div v-if="algorithmStore.error" class="info-row error">
        <span class="info-label">{{ t('info.error') }}</span>
        <span class="info-value">{{ algorithmStore.error }}</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAlgorithmStore } from '@/stores/algorithmStore';
import { useCameraStore } from '@/stores/cameraStore';
import CameraPicker from '@/components/CameraPicker.vue';

const { t } = useI18n();
const algorithmStore = useAlgorithmStore();
const cameraStore = useCameraStore();


const emit = defineEmits<{
  initializeAlgorithm: []
  toggleCamera: []
  togglePause: []
  updateFrameRate: []
  updateConfig: []
  cameraChange: []
}>();

const isLoading = computed(() => algorithmStore.isLoading);

// 监听算法切换，清除模型信息
watch(() => algorithmStore.currentAlgorithm, () => {
  // 切换算法时，清除旧的模型信息，让按钮显示为 "Initialize"
  algorithmStore.setModelInfo(null);
  // 检查新算法的缓存状态
  algorithmStore.checkModelCache();
  console.log('算法已切换，清除模型信息');
});

function getModelName() {
  const modelNames: Record<string, string> = {
    'yolo': t('algorithm.yolo'),
    'mediapipe-pose': t('algorithm.mediapipePose'),
    'face': t('algorithm.faceMesh')
  };
  return modelNames[algorithmStore.currentAlgorithm] || algorithmStore.currentAlgorithm;
}

function onCameraChange() {
  emit('cameraChange');
}

const algorithmStatus = computed(() => {
  if (algorithmStore.error) return 'error';
  if (algorithmStore.modelInfo) return 'initialized';
  return 'idle';
});

function initializeAlgorithm() {
  emit('initializeAlgorithm');
}

function toggleCamera() {
  emit('toggleCamera');
}

function togglePause() {
  emit('togglePause');
}

function updateFrameRate() {
  emit('updateFrameRate');
}

function updateConfig() {
  emit('updateConfig');
}
</script>

<style scoped>
.controls-panel {
  background: #f5f5f5;
  border-radius: 8px;
  padding: 20px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.control-group {
  margin-bottom: 20px;
  padding-bottom: 20px;
  border-bottom: 1px solid #ddd;
}

.control-group:last-child {
  border-bottom: none;
  margin-bottom: 0;
  padding-bottom: 0;
}

.control-group h3 {
  margin: 0;
  font-size: 14px;
  color: #333;
  font-weight: 600;
}

.group-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
  flex-wrap: wrap;
  gap: 8px;
}

.model-status-badges {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.status-badge {
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 10px;
  font-weight: 500;
  white-space: nowrap;
}

.status-badge.cached {
  background: #e3f2fd;
  color: #1976d2;
}

.status-badge.loaded {
  background: #e8f5e9;
  color: #388e3c;
}

.status-badge.not-loaded {
  background: #f5f5f5;
  color: #999;
}

.model-select {
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
}

.control-group select,
.control-group input[type='range'] {
  width: 100%;
  padding: 8px;
  border: 1px solid #ccc;
  border-radius: 4px;
  font-size: 14px;
}

.control-group select {
  margin-bottom: 10px;
}

.btn {
  width: 100%;
  padding: 10px;
  border: none;
  border-radius: 4px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-primary {
  background: #4CAF50;
  color: white;
}

.btn-primary:hover:not(:disabled) {
  background: #45a049;
}

.btn-success {
  background: #2196F3;
  color: white;
}

.btn-success:hover:not(:disabled) {
  background: #0b7dda;
}

.btn-danger {
  background: #f44336;
  color: white;
}

.btn-danger:hover:not(:disabled) {
  background: #da190b;
}

.btn-warning {
  background: #ff9800;
  color: white;
}

.btn-warning:hover:not(:disabled) {
  background: #e68900;
}

.btn-warning:disabled {
  background: #ffcc80;
  cursor: not-allowed;
  opacity: 0.6;
}

.checkbox-group {
  margin: 12px 0;
}

.checkbox-group label {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  font-size: 13px;
  color: #555;
}

.checkbox-group input[type='checkbox'] {
  width: 16px;
  height: 16px;
  cursor: pointer;
}

.slider-group {
  margin: 12px 0;
}

.slider-group label {
  display: block;
  margin-bottom: 6px;
  font-size: 12px;
  color: #666;
  font-weight: 500;
}

.slider-group input[type='range'] {
  width: 100%;
  padding: 0;
  height: 6px;
}

.info-panel {
  background: white;
  border: 1px solid #ddd;
  border-radius: 4px;
  padding: 12px;
  margin-top: 15px;
}

.info-row {
  display: flex;
  justify-content: space-between;
  padding: 6px 0;
  font-size: 12px;
  border-bottom: 1px solid #f0f0f0;
}

.info-row:last-child {
  border-bottom: none;
}

.info-label {
  color: #666;
  font-weight: 500;
}

.info-value {
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 3px;
  font-family: monospace;
}

.info-value.initialized {
  color: #4CAF50;
  background: #e8f5e9;
}

.info-value.idle {
  color: #999;
  background: #f5f5f5;
}

.info-value.error {
  color: #f44336;
  background: #ffebee;
}

.info-value.running {
  color: #2196F3;
  background: #e3f2fd;
}

.model-name {
  color: #2196F3;
  background: #e3f2fd;
}

.info-value.ready {
  color: #ff9800;
  background: #fff3e0;
}

.info-row.error {
  color: #f44336;
}
</style>
