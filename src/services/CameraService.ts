import type { CameraFrame } from '@/types';
import { useToast } from '@/composables/useToast';
import { Capacitor } from '@capacitor/core';
import { Camera } from '@capacitor/camera';

/**
 * 平台检测工具
 */
const PlatformUtils = {
  /**
   * 是否是原生平台（Android/iOS）
   */
  isNative(): boolean {
    return Capacitor.isNativePlatform();
  },
  
  /**
   * 是否是 Android 平台
   */
  isAndroid(): boolean {
    return Capacitor.getPlatform() === 'android';
  },
  
  /**
   * 是否是 iOS 平台
   */
  isIOS(): boolean {
    return Capacitor.getPlatform() === 'ios';
  },
  
  /**
   * 是否是 Web 平台
   */
  isWeb(): boolean {
    return Capacitor.getPlatform() === 'web';
  }
};

/**
 * 摄像头管理服务
 */
export class CameraService {
  private stream: MediaStream | null = null;
  private video: HTMLVideoElement | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private isRunning = false;
  private frameCallback: ((frame: CameraFrame) => void) | null = null;
  private frameRate = 30; // FPS
  private animationFrameId: number | null = null;
  private toast = useToast();

  /**
   * 获取当前平台信息
   */
  getPlatformInfo() {
    return {
      platform: Capacitor.getPlatform(),
      isNative: PlatformUtils.isNative(),
      isAndroid: PlatformUtils.isAndroid(),
      isIOS: PlatformUtils.isIOS(),
      isWeb: PlatformUtils.isWeb(),
    };
  }

  /**
   * 请求摄像头权限（跨平台）
   */
  async requestCameraPermission(): Promise<boolean> {
    console.log('📷 请求摄像头权限，平台:', Capacitor.getPlatform());
    
    if (PlatformUtils.isNative()) {
      // Android/iOS 使用 Capacitor Camera 插件请求权限
      try {
        const permission = await Camera.requestPermissions({ permissions: ['camera'] });
        console.log('原生平台权限状态:', permission);
        return permission.camera === 'granted';
      } catch (error) {
        console.error('原生平台权限请求失败:', error);
        return false;
      }
    } else {
      // Web 平台使用标准 Web API
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        stream.getTracks().forEach(track => track.stop());
        return true;
      } catch (error) {
        console.error('Web平台权限请求失败:', error);
        return false;
      }
    }
  }

  /**
   * 检查摄像头权限（跨平台）
   */
  async checkCameraPermission(): Promise<boolean> {
    console.log('🔍 检查摄像头权限，平台:', Capacitor.getPlatform());
    
    if (PlatformUtils.isNative()) {
      // Android/iOS 使用 Capacitor Camera 插件检查权限
      try {
        const permission = await Camera.checkPermissions();
        console.log('原生平台权限状态:', permission);
        return permission.camera === 'granted';
      } catch (error) {
        console.error('原生平台权限检查失败:', error);
        return false;
      }
    } else {
      // Web 平台使用 Permissions API
      try {
        const permissions = await navigator.permissions.query({ name: 'camera' as PermissionName });
        return permissions.state === 'granted';
      } catch {
        // 某些浏览器不支持 permissions API
        return true;
      }
    }
  }

  /**
   * 获取可用的摄像头列表（跨平台）
   */
  async getAvailableCameras(): Promise<MediaDeviceInfo[]> {
    console.log('📹 获取摄像头列表，平台:', Capacitor.getPlatform());
    
    try {
      // 先确保有权限
      const hasPermission = await this.checkCameraPermission();
      if (!hasPermission) {
        console.log('无摄像头权限，先请求权限...');
        const granted = await this.requestCameraPermission();
        if (!granted) {
          console.error('摄像头权限被拒绝');
          this.toast.error('摄像头权限被拒绝', 3000);
          return [];
        }
      }
      
      // 原生平台：返回模拟的前后摄像头选项
      if (PlatformUtils.isNative()) {
        console.log('原生平台：返回前后摄像头选项');
        // Android/iOS 通过 facingMode 控制前后摄像头
        return [
          { 
            deviceId: 'user', 
            kind: 'videoinput', 
            label: '前置摄像头',
            groupId: 'native',
            toJSON: () => ({})
          } as MediaDeviceInfo,
          { 
            deviceId: 'environment', 
            kind: 'videoinput', 
            label: '后置摄像头',
            groupId: 'native',
            toJSON: () => ({})
          } as MediaDeviceInfo,
        ];
      }
      
      // Web 平台：枚举实际设备
      const tempStream = await navigator.mediaDevices.getUserMedia({ video: true });
      tempStream.getTracks().forEach(track => track.stop());
      
      const devices = await navigator.mediaDevices.enumerateDevices();
      const cameras = devices.filter(device => device.kind === 'videoinput');
      console.log('Web平台摄像头列表:', cameras);
      return cameras;
    } catch (error) {
      console.error('获取摄像头列表失败:', error);
      return [];
    }
  }

  /**
   * 初始化摄像头（跨平台）
   */
  async initialize(videoElement: HTMLVideoElement, deviceId?: string): Promise<void> {
    const platform = Capacitor.getPlatform();
    console.log('🎬 初始化摄像头，平台:', platform, 'deviceId:', deviceId);
    
    try {
      this.video = videoElement;
      this.canvas = document.createElement('canvas');

      // 检查浏览器是否支持摄像头
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('您的浏览器不支持摄像头访问');
      }

      // 原生平台：先请求原生权限
      if (PlatformUtils.isNative()) {
        this.toast.info('正在请求摄像头权限...', 2000);
        const granted = await this.requestCameraPermission();
        if (!granted) {
          throw new Error('摄像头权限被拒绝');
        }
        console.log('✅ 原生摄像头权限已获取');
      } else {
        this.toast.info('正在请求摄像头权限...', 2000);
      }

      // 构建视频约束
      const videoConstraints = this.buildVideoConstraints(deviceId);
      console.log('视频约束:', videoConstraints);

      // 获取摄像头流
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: videoConstraints,
        audio: false,
      });

      // 将流附加到video元素
      this.video.srcObject = this.stream;
      this.toast.success('摄像头权限已获取！', 2000);
      
      this.logStreamInfo();

      // 等待视频准备好
      return new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
          reject(new Error('摄像头初始化超时'));
        }, 10000);

        this.video!.onloadedmetadata = () => {
          clearTimeout(timeout);
          console.log('=== Video Metadata加载完成 ===');
          console.log('Video尺寸:', this.video!.videoWidth, 'x', this.video!.videoHeight);
          
          this.video!.play()
            .then(() => {
              console.log('✅ Video播放成功！');
              this.toast.success('摄像头启动成功！', 2000);
              resolve();
            })
            .catch((err) => {
              console.error('❌ Video播放失败:', err);
              this.toast.error('摄像头播放失败', 3000);
              reject(err);
            });
        };
      });
    } catch (error) {
      console.error('Failed to initialize camera:', error);
      this.handleCameraError(error);
      throw error;
    }
  }

  /**
   * 构建视频约束条件
   */
  private buildVideoConstraints(deviceId?: string): MediaTrackConstraints {
    const isNative = PlatformUtils.isNative();
    
    if (isNative) {
      // 原生平台：使用 facingMode
      const facingMode = deviceId === 'environment' ? 'environment' : 'user';
      
      // 后置摄像头使用更高分辨率
      if (facingMode === 'environment') {
        return {
          facingMode: { exact: 'environment' },
          width: { min: 1280, ideal: 1920 },
          height: { min: 720, ideal: 1080 },
        };
      } else {
        // 前置摄像头
        return {
          facingMode: { ideal: 'user' },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        };
      }
    } else {
      // Web 平台：使用 deviceId
      if (deviceId) {
        return {
          deviceId: { exact: deviceId },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        };
      } else {
        return {
          facingMode: 'user',
          width: { ideal: 1280 },
          height: { ideal: 720 },
        };
      }
    }
  }

  /**
   * 处理摄像头错误
   */
  private handleCameraError(error: unknown): void {
    if (error instanceof Error) {
      if (error.name === 'NotAllowedError') {
        this.toast.error('摄像头权限被拒绝，请在设置中允许访问摄像头', 5000);
      } else if (error.name === 'NotFoundError') {
        this.toast.error('未找到摄像头设备', 5000);
      } else if (error.name === 'NotReadableError') {
        this.toast.error('摄像头正被其他应用占用', 5000);
      } else if (error.name === 'OverconstrainedError') {
        this.toast.error('摄像头不支持请求的分辨率', 5000);
      } else {
        this.toast.error(`摄像头初始化失败: ${error.message}`, 5000);
      }
    }
  }

  /**
   * 记录流信息
   */
  private logStreamInfo(): void {
    if (!this.stream || !this.video) return;
    
    console.log('=== 摄像头Stream信息 ===');
    console.log('平台:', Capacitor.getPlatform());
    console.log('Stream ID:', this.stream.id);
    console.log('Stream active:', this.stream.active);
    const tracks = this.stream.getVideoTracks();
    console.log('Video tracks数量:', tracks.length);
    if (tracks.length > 0) {
      const track = tracks[0];
      if (track) {
        console.log('Track信息:');
        console.log('  - Label:', track.label);
        console.log('  - ReadyState:', track.readyState);
        console.log('  - Enabled:', track.enabled);
        const settings = track.getSettings();
        console.log('  - Settings:', settings);
      }
    }
    console.log('========================');
  }

  /**
   * 启动摄像头流处理
   */
  start(callback?: (frame: CameraFrame) => void): void {
    if (this.isRunning) {
      console.warn('Camera already running');
      return;
    }

    console.log('📹 CameraService.start() 被调用');
    console.log('  - callback 存在:', !!callback);
    console.log('  - video 存在:', !!this.video);
    console.log('  - canvas 存在:', !!this.canvas);
    
    // 确保视频在播放状态
    if (this.video && this.video.paused) {
      this.video.play()
        .then(() => {
          console.log('▶️ 视频已开始播放');
        })
        .catch(err => {
          console.error('❌ 视频播放失败:', err);
        });
    }
    
    this.frameCallback = callback || null;
    this.isRunning = true;
    this.processFrame();
  }

  /**
   * 停止摄像头流处理（但不暂停视频）
   */
  stop(): void {
    if (!this.isRunning) return;
    this.isRunning = false;

    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }

    console.log('📹 摄像头流处理已停止');
  }

  /**
   * 暂停视频播放
   */
  pause(): void {
    if (this.video && !this.video.paused) {
      this.video.pause();
      console.log('⏸️ 视频已暂停');
    }
  }

  /**
   * 恢复视频播放
   */
  resume(): void {
    if (this.video && this.video.paused) {
      this.video.play()
        .then(() => {
          console.log('▶️ 视频已恢复播放');
        })
        .catch(err => {
          console.error('❌ 视频恢复播放失败:', err);
          this.toast.error('视频恢复播放失败', 3000);
        });
    }
  }

  /**
   * 获取当前帧
   */
  getCurrentFrame(): CameraFrame | null {
    if (!this.video || !this.canvas) return null;

    const ctx = this.canvas.getContext('2d');
    if (!ctx) return null;

    this.canvas.width = this.video.videoWidth;
    this.canvas.height = this.video.videoHeight;

    ctx.drawImage(this.video, 0, 0);

    return {
      data: this.canvas,
      width: this.canvas.width,
      height: this.canvas.height,
      timestamp: Date.now(),
    };
  }

  /**
   * 处理帧的内部方法
   */
  private processFrame(): void {
    if (!this.isRunning) {
      console.log('⚠️ processFrame: isRunning=false, 停止处理');
      return;
    }

    const frame = this.getCurrentFrame();
    if (frame && this.frameCallback) {
      // 每 100 帧打印一次日志避免过多
      if (Math.random() < 0.01) {
        console.log('📸 处理帧:', frame.width, 'x', frame.height);
      }
      this.frameCallback(frame);
    } else if (!frame) {
      console.warn('⚠️ 无法获取当前帧');
    } else if (!this.frameCallback) {
      console.warn('⚠️ frameCallback 不存在');
    }

    // 根据帧率调整延迟
    const frameDelay = 1000 / this.frameRate;
    this.animationFrameId = setTimeout(() => {
      this.processFrame();
    }, frameDelay) as any;
  }

  /**
   * 设置帧率
   */
  setFrameRate(fps: number): void {
    this.frameRate = Math.max(1, Math.min(fps, 60));
  }

  /**
   * 拍照并获取图像
   */
  async capturePhoto(): Promise<string | null> {
    if (!this.canvas || !this.video) return null;

    try {
      const ctx = this.canvas.getContext('2d');
      if (!ctx) return null;

      this.canvas.width = this.video.videoWidth;
      this.canvas.height = this.video.videoHeight;
      ctx.drawImage(this.video, 0, 0);

      return this.canvas.toDataURL('image/jpeg', 0.9);
    } catch (error) {
      console.error('Failed to capture photo:', error);
      return null;
    }
  }

  /**
   * 释放摄像头资源
   */
  async dispose(): Promise<void> {
    console.log('🗑️ 释放摄像头资源...');
    
    this.stop();

    if (this.stream) {
      console.log('  - 停止视频流轨道');
      this.stream.getTracks().forEach((track) => {
        console.log('    - 停止轨道:', track.label);
        track.stop();
      });
      this.stream = null;
    }

    if (this.video) {
      console.log('  - 清除video元素的srcObject');
      this.video.srcObject = null;
      this.video = null;
    }

    this.canvas = null;
    this.frameCallback = null;
    
    console.log('✅ 摄像头资源已释放');
  }

  /**
   * 获取摄像头状态
   */
  getStatus() {
    return {
      isRunning: this.isRunning,
      frameRate: this.frameRate,
      videoWidth: this.video?.videoWidth || 0,
      videoHeight: this.video?.videoHeight || 0,
      hasStream: this.stream !== null,
    };
  }
}
