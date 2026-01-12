import { defineStore } from 'pinia';
import { ref } from 'vue';

export const useAlgorithmStore = defineStore('algorithm', () => {
  // State
  const currentAlgorithm = ref('yolo');
  const isLoading = ref(false);  const autoLoad = ref(true);  const error = ref<string | null>(null);
  const modelInfo = ref<Record<string, any> | null>(null);
  const isModelCached = ref(false);
  const config = ref<Record<string, any>>({
    confidenceThreshold: 0.5,
    maxDetections: 100,
  });

  // Methods
  function setCurrentAlgorithm(name: string) {
    currentAlgorithm.value = name;
  }

  function setLoading(value: boolean) {
    isLoading.value = value;
  }

  function setError(msg: string | null) {
    error.value = msg;
  }

  function setModelInfo(info: Record<string, any> | null) {
    modelInfo.value = info;
    // 模型加载后更新缓存状态
    if (info) {
      checkModelCache();
    }
  }

  function setModelCached(value: boolean) {
    isModelCached.value = value;
  }

  // 检查模型是否已缓存（通过 IndexedDB）
  async function checkModelCache() {
    try {
      // TensorFlow.js 使用多种数据库存储模型
      // 常见的数据库名称: 'tensorflowjs', 'model', 或特定的模型路径
      const dbNames = ['tensorflowjs', 'model'];
      
      let foundCache = false;
      
      // 尝试获取所有数据库（现代浏览器支持）
      if (indexedDB.databases) {
        const databases = await indexedDB.databases();
        console.log('🗄️ 找到的 IndexedDB 数据库:', databases.map(db => db.name));
        
        // 检查是否有 tensorflowjs 或 model 相关的数据库
        for (const db of databases) {
          if (db.name && (db.name.includes('tensorflowjs') || db.name.includes('model'))) {
            foundCache = true;
            console.log('✅ 找到模型缓存数据库:', db.name);
            break;
          }
        }
      } else {
        // 旧版浏览器：尝试打开已知的数据库名称
        for (const dbName of dbNames) {
          const hasCached = await new Promise<boolean>((resolve) => {
            const request = indexedDB.open(dbName);
            
            request.onsuccess = () => {
              const db = request.result;
              console.log(`📂 打开数据库 ${dbName}:`, {
                stores: Array.from(db.objectStoreNames),
                version: db.version
              });
              
              // 检查是否有模型相关的 store
              const hasModelStore = Array.from(db.objectStoreNames).some(name => 
                name.includes('model') || name.includes('Model')
              );
              
              db.close();
              resolve(hasModelStore);
            };
            
            request.onerror = () => {
              resolve(false);
            };
            
            request.onblocked = () => {
              resolve(false);
            };
          });
          
          if (hasCached) {
            foundCache = true;
            break;
          }
        }
      }
      
      isModelCached.value = foundCache;
      console.log('💾 模型缓存状态:', foundCache ? '已缓存' : '未缓存');
    } catch (error) {
      console.log('⚠️ 检查模型缓存时出错:', error);
      isModelCached.value = false;
    }
  }

  function updateConfig(newConfig: Record<string, any>) {
    config.value = { ...config.value, ...newConfig };
  }

  function reset() {
    currentAlgorithm.value = 'yolo';
    isLoading.value = false;
    error.value = null;
    modelInfo.value = null;
    config.value = {
      confidenceThreshold: 0.5,
      maxDetections: 100,
    };
  }

  return {
    // State
    currentAlgorithm,
    isLoading,
    autoLoad,
    isModelCached,
    error,
    modelInfo,
    config,

    // Methods
    setCurrentAlgorithm,
    setLoading,
    setError,
    setModelInfo,
    setModelCached,
    checkModelCache,
    updateConfig,
    reset,
  };
});
