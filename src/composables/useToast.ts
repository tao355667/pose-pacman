/**
 * Toast通知组合式函数
 * 类似Android Toast的消息提示
 */
import { ref } from 'vue';

export interface ToastMessage {
  id: number;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  duration: number;
}

const toasts = ref<ToastMessage[]>([]);
let nextId = 0;

export function useToast() {
  const showToast = (
    message: string,
    type: 'info' | 'success' | 'warning' | 'error' = 'info',
    duration: number = 3000
  ) => {
    const id = nextId++;
    const toast: ToastMessage = { id, message, type, duration };
    
    toasts.value.push(toast);

    // 自动移除
    setTimeout(() => {
      removeToast(id);
    }, duration);
  };

  const removeToast = (id: number) => {
    const index = toasts.value.findIndex(t => t.id === id);
    if (index > -1) {
      toasts.value.splice(index, 1);
    }
  };

  return {
    toasts,
    showToast,
    removeToast,
    // 便捷方法
    info: (message: string, duration?: number) => showToast(message, 'info', duration),
    success: (message: string, duration?: number) => showToast(message, 'success', duration),
    warning: (message: string, duration?: number) => showToast(message, 'warning', duration),
    error: (message: string, duration?: number) => showToast(message, 'error', duration),
  };
}
