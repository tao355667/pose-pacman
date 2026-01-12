<template>
  <div class="pacman-page">
    <div class="page-header">
      <div>
        <p v-if="statusText" class="status-text">{{ statusText }}</p>
        <div class="badge-row">
          <span
            v-for="item in statusBadges"
            :key="item.label"
            :class="['badge', item.ok ? 'ok' : 'warn', item.loading ? 'loading' : '']"
          >
            {{ item.label }}
            <span v-if="item.loading"> · 加载中</span>
            <span v-else-if="item.ok"> · 已就绪</span>
            <span v-else> · 未就绪</span>
          </span>
        </div>
      </div>

      <div class="controls">
        <CameraPicker
          :disabled="loadingModel || isStarting"
          style="width: 260px"
        />
        <div class="game-options">
          <label>组数</label>
          <a-input-number
            v-model:value="groupCount"
            :min="1"
            :max="10"
            :disabled="isDetecting || loadingModel"
            style="width: 80px"
          />
          <label>每组豆子数</label>
          <a-input-number
            v-model:value="pelletsPerGroup"
            :min="1"
            :max="50"
            :disabled="isDetecting || loadingModel"
            style="width: 80px"
          />
          <a-checkbox
            v-model:checked="autoFullscreen"
            :disabled="isDetecting || loadingModel"
          >
            全屏
          </a-checkbox>
        </div>
        <a-button
          type="primary"
          :danger="isDetecting"
          :loading="isStarting"
          :disabled="loadingModel || isStarting || (!cameraStore.availableCameras.length && !isDetecting)"
          @click="handleToggle"
        >
          {{ isDetecting ? '停止' : (loadingModel ? '模型加载中' : '开始') }}
        </a-button>
      </div>
    </div>

    <div class="video-shell">
      <div 
        class="video-frame"
      >
        <video
          ref="videoEl"
          class="video"
          :class="{ mirrored: shouldMirror }"
          muted
          playsinline
        ></video>
        <canvas ref="canvasEl" class="overlay"></canvas>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { AIDetectionService } from '@/services'
import { useAlgorithmStore } from '@/stores/algorithmStore'
import { Capacitor } from '@capacitor/core'
import CameraPicker from '@/components/CameraPicker.vue'
import { useCameraStore } from '@/stores/cameraStore'
import { CameraService } from '@/services'
// @ts-ignore
import { App } from '@capacitor/app'

const videoEl = ref<HTMLVideoElement | null>(null)
const canvasEl = ref<HTMLCanvasElement | null>(null)
const streamRef = ref<MediaStream | null>(null)
const loadingModel = ref(true)
const modelLoaded = ref(false)
const cameraError = ref<string | null>(null)
const aiService = new AIDetectionService()
const algorithmStore = useAlgorithmStore()
const cameraStore = useCameraStore()
const cameraService = new CameraService()
const isStarting = ref(false)
const isDetecting = ref(false)
const offscreenCanvas = document.createElement('canvas')
const offscreenCtx = offscreenCanvas.getContext('2d')
const pacmanPos = ref<{ x: number; y: number } | null>(null)
let pacmanAngle = 0 // 弧度，朝向移动方向
const score = ref(0)
const groupCount = ref(3)
const pelletsPerGroup = ref(10)
const autoFullscreen = ref(true)
type GameState = 'idle' | 'countdown' | 'playing' | 'finished'
const gameState = ref<GameState>('idle')
const countdownValue = ref(3)
const startTime = ref(0)
const endTime = ref(0)
const gameTime = computed(() => {
  if (endTime.value === 0) return 0
  return Math.round((endTime.value - startTime.value) / 1000 * 10) / 10
})
// 所有平台都需要镜像（前置摄像头镜像效果）
const shouldMirror = computed(() => true)
const currentGroup = ref(1)
type Pellet = { id: number; x: number; y: number; r: number }
const pellets = ref<Pellet[]>([])
const PACMAN_RADIUS = 80

const spawnPellets = (count: number, width: number, height: number) => {
  const margin = Math.min(width, height) * 0.1 // 屏幕的 10%
  const list: Pellet[] = []
  const maxAttempts = 100 // 最多尝试 100 次放置单个豆子
  
  for (let i = 0; i < count; i++) {
    let placed = false
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const x = Math.random() * (width - margin * 2) + margin
      const y = Math.random() * (height - margin * 2) + margin
      
      // 检查是否与已存在的豆子重叠
      const overlaps = list.some(p => {
        const dist = Math.hypot(x - p.x, y - p.y)
        return dist < (30 + p.r + 15) // 30 是新豆子的半径，+15 是最小间距
      })
      
      if (!overlaps) {
        list.push({ id: i + Math.floor(Math.random() * 100000), r: 30, x, y })
        placed = true
        break
      }
    }
    
    if (!placed) {
      console.warn(`Failed to place pellet ${i + 1} after ${maxAttempts} attempts`)
    }
  }
  
  pellets.value = list
}

const drawPellets = (ctx: CanvasRenderingContext2D, width: number) => {
  ctx.fillStyle = '#FFD54F'
  pellets.value.forEach(p => {
    // 需要镜像x坐标
    const drawX = shouldMirror.value ? width - p.x : p.x
    ctx.beginPath()
    ctx.arc(drawX, p.y, p.r, 0, Math.PI * 2)
    ctx.fill()
  })
}

const checkPelletCollisions = (px: number, py: number) => {
  const remaining: Pellet[] = []
  for (const p of pellets.value) {
    const d = Math.hypot(px - p.x, py - p.y)
    if (d <= PACMAN_RADIUS + p.r) {
      score.value += 1
    } else {
      remaining.push(p)
    }
  }
  pellets.value = remaining
}

const statusText = computed(() => {
  if (cameraError.value) return cameraError.value
  if (loadingModel.value) return 'Loading MediaPipe model...'
  return ''
})

// platform variable no longer needed here; using Capacitor.getPlatform() directly where required

const statusBadges = computed(() => [
  {
    label: '模型缓存',
    ok: algorithmStore.isModelCached,
    loading: loadingModel.value,
  },
  {
    label: '模型加载',
    ok: modelLoaded.value,
    loading: loadingModel.value,
  },
])

const loadAvailableCameras = async () => {
  try {
    const cams = await cameraService.getAvailableCameras()
    cameraStore.setAvailableCameras(cams)
    if (cams.length > 0 && !cameraStore.selectedCameraId) {
      const first = cams[0]
      if (first) cameraStore.setSelectedCamera(first.deviceId)
    }
  } catch (e) {
    console.warn('Failed to enumerate devices', e)
  }
}

const stopStream = () => {
  streamRef.value?.getTracks().forEach(track => track.stop())
  streamRef.value = null
}

const clearOverlay = () => {
  const canvas = canvasEl.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.clearRect(0, 0, canvas.width, canvas.height)
}

const startCamera = async () => {
  try {
    cameraError.value = null
    const deviceId = cameraStore.selectedCameraId || undefined
    
    // 在安卓/iOS原生平台，deviceId是'user'或'environment'，需要用facingMode
    let videoConstraints: MediaTrackConstraints = {
      width: { ideal: 1280 },
      height: { ideal: 720 },
    }
    
    if (deviceId === 'user' || deviceId === 'environment') {
      // 原生平台使用 facingMode
      videoConstraints.facingMode = deviceId as 'user' | 'environment'
    } else if (deviceId) {
      // Web 平台使用 deviceId
      videoConstraints.deviceId = { exact: deviceId }
    } else {
      // 默认后置摄像头
      videoConstraints.facingMode = 'environment'
    }
    
    console.log('PacmanView starting camera with constraints:', videoConstraints)
    const stream = await navigator.mediaDevices.getUserMedia({
      video: videoConstraints,
      audio: false,
    })
    streamRef.value = stream
    if (videoEl.value) {
      videoEl.value.srcObject = stream
      await videoEl.value.play()
    }
  } catch (error) {
    console.error('Failed to start camera:', error)
    cameraError.value = '无法访问摄像头'
  }
}

const waitForVideoReady = () =>
  new Promise<void>((resolve) => {
    const video = videoEl.value
    if (!video) return resolve()
    if (video.readyState >= 2 && video.videoWidth > 0) return resolve()
    const onLoaded = () => {
      video.removeEventListener('loadedmetadata', onLoaded)
      resolve()
    }
    video.addEventListener('loadedmetadata', onLoaded)
  })

const poseConnections: Array<[number, number]> = [
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16], // shoulders -> elbows -> wrists
  [11, 23], [12, 24], [23, 24], // torso top
  [23, 25], [25, 27], [27, 29], [29, 31], // left leg
  [24, 26], [26, 28], [28, 30], [30, 32], // right leg
  [15, 17], [17, 19], [19, 21], // left hand
  [16, 18], [18, 20], [20, 22], // right hand
  [9, 10], [1, 2], [2, 3], [3, 7], [0, 1], [0, 4], [4, 5], [5, 6], [6, 8], // face outline rough
]

const drawPacman = (ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, canvasWidth: number) => {
  const radius = PACMAN_RADIUS
  const mouthAngle = 0.4
  
  // 需要镜像x坐标和角度
  let drawX = x
  let drawAngle = angle
  if (shouldMirror.value) {
    drawX = canvasWidth - x
    drawAngle = Math.PI - angle // 镜像角度
  }
  
  const start = drawAngle + mouthAngle
  const end = drawAngle - mouthAngle + Math.PI * 2
  ctx.fillStyle = '#FFD700'
  ctx.beginPath()
  ctx.moveTo(drawX, y)
  ctx.arc(drawX, y, radius, start, end)
  ctx.closePath()
  ctx.fill()

  // eye
  const eyeOffsetAngle = drawAngle - Math.PI / 2
  const eyeX = drawX + Math.cos(eyeOffsetAngle) * (radius * 0.4)
  const eyeY = y + Math.sin(eyeOffsetAngle) * (radius * 0.4)
  ctx.fillStyle = '#000'
  ctx.beginPath()
  ctx.arc(eyeX, eyeY, 3, 0, Math.PI * 2)
  ctx.fill()
}

const drawDetections = (result: any) => {
  const canvas = canvasEl.value
  const video = videoEl.value
  if (!canvas || !video) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const width = video.videoWidth || canvas.clientWidth
  const height = video.videoHeight || canvas.clientHeight
  if (canvas.width !== width) canvas.width = width
  if (canvas.height !== height) canvas.height = height

  ctx.clearRect(0, 0, width, height)

  // 倒计时界面
  if (gameState.value === 'countdown') {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)'
    ctx.fillRect(0, 0, width, height)
    ctx.fillStyle = '#FFFFFF'
    ctx.font = 'bold 120px system-ui, -apple-system, Segoe UI, Roboto'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(String(countdownValue.value), width / 2, height / 2)
    return
  }

  // 游戏结束界面
  if (gameState.value === 'finished') {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)'
    ctx.fillRect(0, 0, width, height)
    ctx.fillStyle = '#FFD700'
    ctx.font = 'bold 48px system-ui, -apple-system, Segoe UI, Roboto'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('游戏结束', width / 2, height / 2 - 80)
    
    ctx.fillStyle = '#FFFFFF'
    ctx.font = 'bold 32px system-ui, -apple-system, Segoe UI, Roboto'
    ctx.fillText(`分数: ${score.value}`, width / 2, height / 2)
    ctx.fillText(`用时: ${gameTime.value}s`, width / 2, height / 2 + 50)
    
    ctx.font = 'bold 20px system-ui, -apple-system, Segoe UI, Roboto'
    ctx.fillText('点击屏幕或按空格键开始下一轮', width / 2, height / 2 + 120)
    return
  }

  // 正常游戏画面
  const detections = result?.detections || []
  ctx.lineWidth = 2
  let pacTarget: { x: number; y: number } | null = null
  detections.forEach((det: any) => {
    // keypoints
    if (det.keypoints?.length) {
      const kps: Array<any> = det.keypoints

      // skeleton lines
      ctx.strokeStyle = 'rgba(0, 255, 140, 0.9)'
      ctx.lineWidth = 2
      poseConnections.forEach(([a, b]) => {
        const kpA = kps[a]
        const kpB = kps[b]
        if (!kpA || !kpB) return
        if ((kpA.score ?? 0) < 0.3 || (kpB.score ?? 0) < 0.3) return
        // 需要镜像x坐标
        const xA = shouldMirror.value ? width - kpA.x : kpA.x
        const xB = shouldMirror.value ? width - kpB.x : kpB.x
        ctx.beginPath()
        ctx.moveTo(xA, kpA.y)
        ctx.lineTo(xB, kpB.y)
        ctx.stroke()
      })

      // keypoints dots
      ctx.fillStyle = 'rgba(255, 230, 0, 0.95)'
      kps.forEach((kp) => {
        if ((kp.score ?? 0) < 0.3) return
        // 需要镜像x坐标
        const drawX = shouldMirror.value ? width - kp.x : kp.x
        ctx.beginPath()
        ctx.arc(drawX, kp.y, 3.5, 0, Math.PI * 2)
        ctx.fill()
      })

      // Get shoulders midpoint slightly lower (作为吃豆人目标位置)
      const leftShoulder = kps[11]
      const rightShoulder = kps[12]
      if (leftShoulder && rightShoulder && (leftShoulder.score ?? 0) > 0.4 && (rightShoulder.score ?? 0) > 0.4) {
        const midX = (leftShoulder.x + rightShoulder.x) / 2
        const midY = (leftShoulder.y + rightShoulder.y) / 2 + 24 // offset downward
        pacTarget = { x: midX, y: midY }
        const prev = pacmanPos.value
        if (prev) {
          const dx = midX - prev.x
          const dy = midY - prev.y
          const len = Math.hypot(dx, dy)
          if (len > 1) {
            pacmanAngle = Math.atan2(dy, dx)
          }
        }
      }
    }
  })

  // 初始化随机点
  if (pellets.value.length === 0 && width > 0 && height > 0) {
    // 只生成单组豆子
    spawnPellets(pelletsPerGroup.value, width, height)
  }

  // 如果有吃豆人目标位置，则更新位置、检查碰撞并绘制
  if (pacTarget) {
    const { x: px, y: py } = pacTarget as { x: number; y: number }
    pacmanPos.value = pacTarget
    checkPelletCollisions(px, py)
    
    // 检查当前组是否完成（该组豆子都被吃掉）
    if (pellets.value.length === 0 && gameState.value === 'playing') {
      // 如果还有下一组，生成下一组
      if (currentGroup.value < groupCount.value) {
        currentGroup.value++
      } else {
        // 所有组都完成，游戏结束
        endTime.value = Date.now()
        gameState.value = 'finished'
      }
    }
  }

  // 绘制点和吃豆人（点在下、吃豆人在上）
  drawPellets(ctx, width)
  if (pacmanPos.value) {
    drawPacman(ctx, pacmanPos.value.x, pacmanPos.value.y, pacmanAngle, width)
  }

  // 绘制分数（上方中心）
  ctx.save()
  ctx.fillStyle = '#FFFFFF'
  ctx.font = 'bold 36px system-ui, -apple-system, Segoe UI, Roboto'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'top'
  ctx.shadowColor = 'rgba(0,0,0,0.6)'
  ctx.shadowBlur = 4
  ctx.shadowOffsetX = 0
  ctx.shadowOffsetY = 1
  ctx.fillText(`分数: ${score.value}`, width / 2, 30)
  ctx.restore()
}

const detectionLoop = async () => {
  if (!isDetecting.value) return
  await new Promise(requestAnimationFrame)

  const video = videoEl.value
  if (!video || !offscreenCtx) {
    detectionLoop()
    return
  }

  const width = video.videoWidth
  const height = video.videoHeight
  if (!width || !height) {
    detectionLoop()
    return
  }

  offscreenCanvas.width = width
  offscreenCanvas.height = height
  offscreenCtx.drawImage(video, 0, 0, width, height)

  try {
    const result = await aiService.detect({ data: offscreenCanvas, width, height, timestamp: performance.now() })
    drawDetections(result)
  } catch (e) {
    console.error('Detection failed:', e)
  }

  detectionLoop()
}

const handleStart = async () => {
  if (loadingModel.value || isStarting.value) return
  isStarting.value = true
  stopStream()
  await startCamera()
  await waitForVideoReady()
  
  // 重置游戏状态
  score.value = 0
  pellets.value = []
  pacmanPos.value = null
  gameState.value = 'countdown'
  countdownValue.value = 3
  startTime.value = 0
  endTime.value = 0
  currentGroup.value = 1
  
  // 立即启动检测循环（用于绘制倒计时等界面）
  isDetecting.value = true
  detectionLoop()
  
  // 自动进入全屏模式
  if (autoFullscreen.value) {
    const frame = document.querySelector('.video-frame') as HTMLElement | null
    if (frame && !document.fullscreenElement) {
      try {
        await frame.requestFullscreen({ navigationUI: 'hide' } as any)
      } catch (e) {
        console.warn('Auto fullscreen failed:', e)
      }
    }
  }
  
  // 倒计时逻辑
  const countdownInterval = setInterval(() => {
    countdownValue.value--
    if (countdownValue.value <= 0) {
      clearInterval(countdownInterval)
      gameState.value = 'playing'
      startTime.value = Date.now()
    }
  }, 1000)
  
  isStarting.value = false
}

// 开始新一轮游戏（不重置摄像头，只重置游戏状态）
const startNewRound = () => {
  // 重置游戏状态
  score.value = 0
  pellets.value = []
  pacmanPos.value = null
  gameState.value = 'countdown'
  countdownValue.value = 3
  startTime.value = 0
  endTime.value = 0
  currentGroup.value = 1
  
  // 倒计时逻辑
  const countdownInterval = setInterval(() => {
    countdownValue.value--
    if (countdownValue.value <= 0) {
      clearInterval(countdownInterval)
      gameState.value = 'playing'
      startTime.value = Date.now()
    }
  }, 1000)
}

const handleStop = () => {
  isDetecting.value = false
  gameState.value = 'idle'
  stopStream()
  clearOverlay()
  if (videoEl.value) {
    videoEl.value.pause()
    videoEl.value.srcObject = null
  }
}

const handleToggle = async () => {
  if (isDetecting.value) {
    handleStop()
    return
  }
  await handleStart()
}

onMounted(async () => {
  try {
    algorithmStore.setCurrentAlgorithm('mediapipe-pose')
    await algorithmStore.checkModelCache()
    loadingModel.value = true
    await aiService.initialize('mediapipe-pose', { deviceType: 'auto' })
    modelLoaded.value = true
    algorithmStore.setModelInfo({ name: 'mediapipe-pose' })
  } catch (error) {
    console.error('Failed to load MediaPipe model:', error)
    cameraError.value = '模型加载失败'
    modelLoaded.value = false
  } finally {
    loadingModel.value = false
  }
  await loadAvailableCameras()

  // 仅让本页的视频容器进入全屏
  const onRequestFullscreen = async () => {
    const frame = document.querySelector('.video-frame') as HTMLElement | null
    if (!frame) return
    try {
      if (!document.fullscreenElement) {
        if (frame.requestFullscreen) {
          await frame.requestFullscreen({ navigationUI: 'hide' } as any)
        } else {
          await Promise.resolve()
        }
        // 隐藏安卓状态栏
        if (Capacitor.getPlatform() === 'android' && (window as any).CapacitorStatusBar) {
          try {
            (window as any).CapacitorStatusBar.hide()
          } catch (e) {
            console.warn('Failed to hide status bar:', e)
          }
        }
        if (Capacitor.getPlatform() === 'android' && (screen as any).orientation?.lock) {
          try { await (screen as any).orientation.lock('portrait-primary') } catch {}
        }
      } else if (document.exitFullscreen) {
        await document.exitFullscreen()
      }
    } catch (e) {
      console.warn('Fullscreen request failed:', e)
    }
  }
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
        try { (screen as any).orientation.unlock() } catch {}
      }
    }
  }
  
  // Canvas 点击事件：游戏结束后点击重新开始
  const onCanvasClick = () => {
    if (gameState.value === 'finished' && isDetecting.value) {
      startNewRound()
    }
  }
  
  // PC端键盘事件：按空格键开始下一轮游戏
  const onKeydown = (e: KeyboardEvent) => {
    if (e.code === 'Space' && gameState.value === 'finished' && isDetecting.value) {
      e.preventDefault()
      startNewRound()
    }
  }
  
  window.addEventListener('app:request-video-fullscreen', onRequestFullscreen)
  document.addEventListener('fullscreenchange', onFsChange)
  document.addEventListener('keydown', onKeydown)
  canvasEl.value?.addEventListener('click', onCanvasClick)

  // 清理监听
  let cleanup = () => {
    window.removeEventListener('app:request-video-fullscreen', onRequestFullscreen)
    document.removeEventListener('fullscreenchange', onFsChange)
    document.removeEventListener('keydown', onKeydown)
    canvasEl.value?.removeEventListener('click', onCanvasClick)
  }

  // 安卓返回键处理：全屏时优先退出全屏
  if (Capacitor.getPlatform() === 'android') {
    const unsubscribePromise = App.addListener('backButton', async () => {
      if (document.fullscreenElement) {
        await document.exitFullscreen()
      }
      // 否则允许默认返回行为（返回上一页或关闭应用）
    })
    
    // 在cleanup中移除监听器
    const originalCleanup = cleanup
    cleanup = () => {
      originalCleanup()
      unsubscribePromise?.then((unsub: any) => unsub.remove())
    }
  }

  // 在当前 onMounted 作用域中注册 onUnmounted 清理
  onUnmounted(() => cleanup())
})

onUnmounted(() => {
  isDetecting.value = false
  stopStream()
  aiService.dispose()
})
</script>

<style>
/* 全局样式：全屏时保持翻转效果 - scoped 样式对 :fullscreen 伪类不生效 */
.video-frame:fullscreen {
  max-width: none !important;
  border-radius: 0 !important;
  box-shadow: none !important;
}

/* Windows端镜像翻转 - 只对video元素生效 */
.video.mirrored {
  transform: scaleX(-1);
}

/* 全屏时也保持镜像 */
.video-frame:fullscreen .video.mirrored {
  transform: scaleX(-1) !important;
}
</style>

<style scoped>
.pacman-page {
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-height: calc(100vh - 120px);
}

.page-header h1 {
  font-size: 28px;
  margin: 0 0 8px;
}

.page-header p {
  margin: 0;
  color: #666;
}

.status-text {
  margin-top: 6px;
  color: #999;
  font-size: 14px;
}

.badge-row {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: 8px;
}

.badge {
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 12px;
  border: 1px solid transparent;
  background: #f5f5f5;
  color: #666;
}

.badge.ok {
  border-color: #52c41a;
  color: #389e0d;
  background: #f6ffed;
}

.badge.warn {
  border-color: #d9d9d9;
  color: #8c8c8c;
  background: #fafafa;
}

.badge.loading {
  border-style: dashed;
}

.controls {
  display: flex;
  gap: 12px;
  align-items: center;
}

.game-options {
  display: flex;
  gap: 8px;
  align-items: center;
}

.game-options label {
  font-size: 14px;
  color: #666;
}

.video-shell {
  flex: 1;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 8px;
}

.video-frame {
  width: 100%;
  max-width: 1280px;
  aspect-ratio: 16 / 9;
  background: #0c0c0c;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.35);
  position: relative;
}

.video {
  width: 100%;
  height: 100%;
  object-fit: cover;
  background: #000;
  display: block;
}

.overlay {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: auto;
  cursor: pointer;
}

@media (max-width: 768px) {
  .pacman-page {
    padding: 16px;
  }

  .video-frame {
    border-radius: 10px;
  }
}
</style>
