import { createI18n } from 'vue-i18n';
import zhCN from './locales/zh-CN';
import enUS from './locales/en-US';

export type MessageSchema = typeof zhCN;

// 获取浏览器语言或本地存储的语言
function getDefaultLocale(): 'zh-CN' | 'en-US' {
  const savedLocale = localStorage.getItem('locale');
  if (savedLocale === 'zh-CN' || savedLocale === 'en-US') {
    return savedLocale;
  }
  
  const browserLang = navigator.language;
  if (browserLang.startsWith('zh')) {
    return 'zh-CN';
  }
  return 'en-US';
}

const i18n = createI18n<[MessageSchema], 'zh-CN' | 'en-US'>({
  legacy: false, // 使用 Composition API 模式
  locale: getDefaultLocale(),
  fallbackLocale: 'en-US',
  messages: {
    'zh-CN': zhCN,
    'en-US': enUS,
  },
});

// 切换语言并保存到本地存储
export function setLocale(locale: 'zh-CN' | 'en-US') {
  (i18n.global.locale as any).value = locale;
  localStorage.setItem('locale', locale);
  document.documentElement.setAttribute('lang', locale);
}

// 获取当前语言
export function getLocale(): 'zh-CN' | 'en-US' {
  return (i18n.global.locale as any).value;
}

export default i18n;
