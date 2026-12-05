import DefaultTheme from 'vitepress/theme'
import { h } from 'vue'
import type { Theme } from 'vitepress'
import AiNotice from './AiNotice.vue'
import AiPromptButton from './AiPromptButton.vue'
import './style.css'

const theme: Theme = {
  extends: DefaultTheme,
  Layout: () =>
    h(DefaultTheme.Layout, null, {
      // 每一頁都要看得到 AI 生成聲明
      'doc-before': () => h(AiNotice),
      // 「複製給 AI 的提示詞」按鈕只放在首頁
      'home-hero-actions-after': () => h(AiPromptButton),
      'home-hero-before': () => h('div', { class: 'ai-notice-home' }, [h(AiNotice)])
    })
}

export default theme
