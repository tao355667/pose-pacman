import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import type { AlgorithmOutput, DetectionResult } from '@/types';

export const useDetectionStore = defineStore('detection', () => {
  // State
  const detections = ref<DetectionResult[]>([]);
  const isProcessing = ref(false);
  const currentFrameTime = ref(0);
  const processingTime = ref(0);
  const fps = ref(0);
  const frameCount = ref(0);
  const frameTimestamps = ref<number[]>([]);

  // Computed
  const detectionCount = computed(() => detections.value.length);
  const averageConfidence = computed(() => {
    if (detections.value.length === 0) return 0;
    const sum = detections.value.reduce((acc, det) => acc + det.confidence, 0);
    return sum / detections.value.length;
  });

  // Methods
  function updateDetections(output: AlgorithmOutput) {
    console.log('🔍 检测结果:', output.detections.length, '个目标');
    detections.value = output.detections;
    processingTime.value = output.processingTime;
    currentFrameTime.value = output.timestamp;
    frameCount.value++;

    // 计算FPS
    frameTimestamps.value.push(output.timestamp);
    if (frameTimestamps.value.length > 30) {
      frameTimestamps.value.shift();
    }

    if (frameTimestamps.value.length > 1) {
      const last = frameTimestamps.value[frameTimestamps.value.length - 1];
      const first = frameTimestamps.value[0];
      if (last !== undefined && first !== undefined) {
        const timeSpan = last - first;
        fps.value = Math.round((frameTimestamps.value.length / timeSpan) * 1000);
      }
    }
  }

  function setProcessing(value: boolean) {
    isProcessing.value = value;
  }

  function clearDetections() {
    detections.value = [];
    frameCount.value = 0;
    frameTimestamps.value = [];
    fps.value = 0;
  }

  function reset() {
    detections.value = [];
    isProcessing.value = false;
    currentFrameTime.value = 0;
    processingTime.value = 0;
    fps.value = 0;
    frameCount.value = 0;
    frameTimestamps.value = [];
  }

  return {
    // State
    detections,
    isProcessing,
    currentFrameTime,
    processingTime,
    fps,
    frameCount,

    // Computed
    detectionCount,
    averageConfidence,

    // Methods
    updateDetections,
    setProcessing,
    clearDetections,
    reset,
  };
});
