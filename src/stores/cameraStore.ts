import { defineStore } from 'pinia';
import { ref, computed } from 'vue';

export const useCameraStore = defineStore('camera', () => {
  // State
  const isInitialized = ref(false);
  const isRunning = ref(false);
  const isPaused = ref(false);
  const frameRate = ref(30);
  const videoWidth = ref(1280);
  const videoHeight = ref(720);
  const error = ref<string | null>(null);
  const availableCameras = ref<MediaDeviceInfo[]>([]);
  const selectedCameraId = ref<string>('');
  const showDebug = ref(false);

  // Computed
  const status = computed(() => {
    if (error.value) return 'error';
    if (isRunning.value) return 'running';
    if (isInitialized.value) return 'ready';
    return 'idle';
  });

  const aspectRatio = computed(() => {
    if (videoHeight.value === 0) return 16 / 9;
    return videoWidth.value / videoHeight.value;
  });

  // Methods
  function setInitialized(value: boolean) {
    isInitialized.value = value;
  }

  function setRunning(value: boolean) {
    isRunning.value = value;
  }

  function setFrameRate(rate: number) {
    frameRate.value = Math.max(1, Math.min(rate, 60));
  }

  function setVideoResolution(width: number, height: number) {
    videoWidth.value = width;
    videoHeight.value = height;
  }

  function setError(msg: string | null) {
    error.value = msg;
  }

  function setAvailableCameras(cameras: MediaDeviceInfo[]) {
    availableCameras.value = cameras;
  }

  function setSelectedCamera(deviceId: string) {
    selectedCameraId.value = deviceId;
  }

  function reset() {
    isInitialized.value = false;
    isRunning.value = false;
    isPaused.value = false;
    frameRate.value = 30;
    videoWidth.value = 1280;
    videoHeight.value = 720;
    error.value = null;
    availableCameras.value = [];
    selectedCameraId.value = '';
    showDebug.value = false;
  }

  return {
    // State
    isInitialized,
    isRunning,
    isPaused,
    frameRate,
    videoWidth,
    videoHeight,
    error,
    availableCameras,
    selectedCameraId,
    showDebug,

    // Computed
    status,
    aspectRatio,

    // Methods
    setInitialized,
    setRunning,
    setFrameRate,
    setVideoResolution,
    setError,
    setAvailableCameras,
    setSelectedCamera,
    reset,
  };
});
