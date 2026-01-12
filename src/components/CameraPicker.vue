<template>
  <a-select
    v-model:value="selectedId"
    :options="options"
    :disabled="disabled"
    :loading="loading"
    :placeholder="placeholder || '选择摄像头'"
    v-bind="$attrs"
    @change="onChange"
  />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useCameraStore } from '@/stores/cameraStore'

const props = defineProps<{
  disabled?: boolean
  loading?: boolean
  placeholder?: string
}>()

const emit = defineEmits<{
  (e: 'change', value?: string): void
}>()

const cameraStore = useCameraStore()

const selectedId = computed({
  get: () => cameraStore.selectedCameraId || undefined,
  set: (v?: string) => cameraStore.setSelectedCamera(v || '')
})

const options = computed(() =>
  (cameraStore.availableCameras || []).map((c: MediaDeviceInfo) => ({
    label: c.label || `摄像头 ${c.deviceId.substring(0, 8)}`,
    value: c.deviceId,
  }))
)

function onChange(v?: string) {
  emit('change', v)
}
</script>

<style scoped>
/* Options rendered by Ant Design; parent controls width via attrs */
</style>
