<script setup lang="ts">
import { ref } from 'vue'
import DetectorView from './views/DetectorView.vue'
import PacmanView from './views/PacmanView.vue'
import Toast from './components/Toast.vue'
import MainLayout from './layouts/MainLayout.vue'

const currentPage = ref('detector')

const handlePageChange = (page: string) => {
  currentPage.value = page
}
</script>

<template>
  <MainLayout @page-change="handlePageChange">
    <DetectorView v-if="currentPage === 'detector'" />
    <PacmanView v-else-if="currentPage === 'pacman'" />
    <div v-else class="placeholder-page">
      <h2>{{ currentPage }}</h2>
      <p>该页面正在开发中...</p>
    </div>
  </MainLayout>
  <Toast />
</template>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  background: #f0f0f0;
}

#app {
  width: 100%;
  min-height: 100vh;
}

.placeholder-page {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  min-height: 400px;
  color: #666;
}

.placeholder-page h2 {
  font-size: 24px;
  margin-bottom: 16px;
  text-transform: capitalize;
}

.placeholder-page p {
  color: #999;
}
</style>
