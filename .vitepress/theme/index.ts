import DefaultTheme from 'vitepress/theme'
import { h } from 'vue'
import type { Theme } from 'vitepress'
import ReportPageIssue from './contact/ReportPageIssue.vue'
import './style.css'

const theme: Theme = {
  extends: DefaultTheme,
  Layout: () =>
    h(DefaultTheme.Layout, null, {
      // 每篇文件（layout: doc）內文結束後的版位；元件自己判斷是否顯示，
      // 首頁與聯絡頁不會出現。
      'doc-after': () => h(ReportPageIssue)
    })
}

export default theme
