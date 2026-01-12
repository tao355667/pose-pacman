<template>
  <a-layout class="main-layout">
    <!-- Sider Sidebar -->
    <a-layout-sider
      v-model:collapsed="collapsed"
      :trigger="null"
      collapsible
      :width="200"
      :collapsed-width="80"
      class="layout-sider"
    >
      <div class="logo-container">
        <div class="logo">
          <span v-if="!collapsed" class="logo-text">pose-pacman</span>
          <span v-else class="logo-icon">P</span>
        </div>
      </div>

      <a-menu
        v-model:selectedKeys="selectedKeys"
        mode="inline"
        theme="dark"
        @click="handleMenuClick"
      >
        <a-menu-item key="detector">
          <template #icon>
            <camera-outlined />
          </template>
          <span>{{ t('menu.detector') }}</span>
        </a-menu-item>
        <a-menu-item key="pacman">
          <template #icon>
            <smile-outlined />
          </template>
          <span>{{ t('menu.pacman') }}</span>
        </a-menu-item>
        <a-menu-item key="settings">
          <template #icon>
            <setting-outlined />
          </template>
          <span>{{ t('menu.settings') }}</span>
        </a-menu-item>
        <a-menu-item key="about">
          <template #icon>
            <info-circle-outlined />
          </template>
          <span>{{ t('menu.about') }}</span>
        </a-menu-item>
      </a-menu>
    </a-layout-sider>

    <!-- Main Content Layout -->
    <a-layout class="layout-content">
      <!-- Header -->
      <a-layout-header class="layout-header">
        <div class="header-left">
          <menu-fold-outlined
            v-if="!collapsed"
            class="trigger"
            @click="collapsed = true"
          />
          <menu-unfold-outlined
            v-else
            class="trigger"
            @click="collapsed = false"
          />
          <span class="header-title">{{ currentPageTitle }}</span>
        </div>

        <div class="header-right">
          <a-space>
            <!-- Language Selector -->
            <a-select
              v-model:value="currentLocale"
              class="language-select"
              @change="handleLocaleChange"
              :style="{ width: '100px' }"
            >
              <a-select-option value="en-US">English</a-select-option>
              <a-select-option value="zh-CN">中文</a-select-option>
            </a-select>

            <!-- Fullscreen Toggle -->
            <a-button
              type="text"
              size="large"
              @click="toggleFullscreen"
              :title="t('app.fullscreen')"
            >
              <template #icon>
                <fullscreen-outlined />
              </template>
            </a-button>

            <!-- Theme Toggle -->
            <a-button
              type="text"
              size="large"
              @click="handleThemeToggle"
            >
              <template #icon>
                <setting-outlined />
              </template>
            </a-button>

            <!-- User Menu -->
            <a-dropdown>
              <template #overlay>
                <a-menu @click="handleUserMenuClick">
                  <a-menu-item key="profile">
                    <user-outlined />
                    {{ t('user.profile') }}
                  </a-menu-item>
                  <a-menu-divider />
                  <a-menu-item key="logout">
                    <logout-outlined />
                    {{ t('user.logout') }}
                  </a-menu-item>
                </a-menu>
              </template>
              <a-button type="text" size="large">
                <template #icon>
                  <user-outlined />
                </template>
              </a-button>
            </a-dropdown>
          </a-space>
        </div>
      </a-layout-header>

      <!-- Content -->
      <a-layout-content class="layout-main-content">
        <!-- Exit fullscreen button -->
        <a-button
          v-if="isFullscreen"
          class="exit-fullscreen-btn"
          type="primary"
          shape="circle"
          size="large"
          @click="exitFullscreen"
          :title="t('app.exitFullscreen')"
        >
          <template #icon>
            <fullscreen-exit-outlined />
          </template>
        </a-button>
        <slot />
      </a-layout-content>

      <!-- Footer -->
      <a-layout-footer class="layout-footer">
        <div class="footer-content">
          <p>&copy; 2025 pose-pacman. {{ t('app.allRightsReserved') }}</p>
        </div>
      </a-layout-footer>
    </a-layout>
  </a-layout>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  CameraOutlined,
  SettingOutlined,
  InfoCircleOutlined,
  UserOutlined,
  LogoutOutlined,
  FullscreenOutlined,
  FullscreenExitOutlined,
  SmileOutlined,
} from '@ant-design/icons-vue'

const { t, locale } = useI18n()

// State
const collapsed = ref(false)
const selectedKeys = ref(['detector'])
const theme = ref<'light' | 'dark'>('light')
const currentLocale = ref(locale.value)
const isFullscreen = ref(false)

// Computed
const currentPageTitle = computed(() => {
  const titles: Record<string, string> = {
    detector: t('menu.detector'),
    pacman: t('menu.pacman'),
    settings: t('menu.settings'),
    about: t('menu.about'),
  }
  const key = selectedKeys.value[0] as string
  return titles[key] || t('app.title')
})

// Emits
const emit = defineEmits<{
  (e: 'pageChange', page: string): void
}>()

// Methods
const handleMenuClick = (e: any) => {
  selectedKeys.value = [e.key]
  emit('pageChange', e.key)
}

const handleLocaleChange = (value: string) => {
  locale.value = value
  currentLocale.value = value
}

const handleThemeToggle = () => {
  theme.value = theme.value === 'light' ? 'dark' : 'light'
}

const toggleFullscreen = () => {
  if (document.fullscreenElement) {
    if (document.exitFullscreen) document.exitFullscreen()
    return
  }
  // 仅请求视频区域全屏：广播事件，由具体页面自行处理
  const evt = new CustomEvent('app:request-video-fullscreen')
  window.dispatchEvent(evt)
}

const exitFullscreen = () => {
  isFullscreen.value = false
  if (document.exitFullscreen) {
    document.exitFullscreen()
  }
}

// 监听 ESC 退出全屏
const handleFullscreenChange = () => {
  if (!document.fullscreenElement) {
    isFullscreen.value = false
  }
}

// 添加全屏变化监听
if (typeof document !== 'undefined') {
  document.addEventListener('fullscreenchange', handleFullscreenChange)
}

const handleUserMenuClick = (e: any) => {
  if (e.key === 'logout') {
    // Handle logout
    console.log('Logout clicked')
  } else if (e.key === 'profile') {
    // Handle profile
    console.log('Profile clicked')
  }
}
</script>

<style scoped lang="css">
.main-layout {
  min-height: 100vh;
  background: #f5f5f5;
}

.layout-sider {
  background: #001529;
  box-shadow: 2px 0 8px rgba(0, 0, 0, 0.1);
}

.layout-sider :deep(.ant-layout-sider-children) {
  background: #001529;
}

.logo-container {
  height: 64px;
  padding: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.logo {
  width: 100%;
  height: 32px;
  border-radius: 6px;
  background: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #333333;
  font-weight: bold;
  font-size: 16px;
  transition: all 0.3s ease;
}

.logo-text {
  font-size: 16px;
  letter-spacing: 2px;
}

.logo-icon {
  font-size: 14px;
}

.layout-content {
  display: flex;
  flex-direction: column;
}

.layout-header {
  background: white;
  padding: 0 24px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid #f0f0f0;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 16px;
}

.trigger {
  font-size: 18px;
  line-height: 64px;
  cursor: pointer;
  transition: color 0.3s;
}

.trigger:hover {
  color: #667eea;
}

.header-title {
  font-size: 16px;
  font-weight: 600;
  color: #262626;
}

.header-right {
  display: flex;
  align-items: center;
}

.language-select {
  font-size: 12px;
}

.layout-main-content {
  flex: 1;
  padding: 0;
  margin: 0;
  position: relative;
}

.exit-fullscreen-btn {
  position: fixed;
  top: 16px;
  right: 16px;
  z-index: 1000;
  opacity: 0.7;
  transition: opacity 0.3s;
}

.exit-fullscreen-btn:hover {
  opacity: 1;
}

.layout-footer {
  background: white;
  padding: 24px;
  text-align: center;
  border-top: 1px solid #f0f0f0;
  margin-top: auto;
}

.footer-content {
  color: #666;
  font-size: 12px;
}

.layout-footer p {
  margin: 0;
}

/* Responsive */
@media (max-width: 768px) {
  .layout-header {
    padding: 0 16px;
  }

  .header-title {
    font-size: 14px;
  }

  .language-select {
    display: none;
  }
}
</style>
