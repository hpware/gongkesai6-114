<script setup lang="ts">
/**
 * 每頁指南內文底部的「回報本頁問題」連結。
 *
 * 透過主題的 `doc-after` 版位掛在每一篇文件（layout: doc）之後；首頁與
 * 聯絡頁本身不顯示。連結每次都依目前路由重新計算，所以用戶端換頁後仍然
 * 指向正確的頁面。
 */
import { computed } from 'vue'
import { useData, useRoute, withBase } from 'vitepress'
import { buildReportLink } from '../contact/message'

const route = useRoute()
const { frontmatter, page } = useData()

/** 聯絡頁本身不顯示回報連結（含查詢字串與有無 .html 的寫法）。 */
const isContactPage = computed(() => {
  const path = route.path.replace(/\.html$/, '').replace(/\/$/, '')
  return path.endsWith('/guide/contact')
})

/** 只在一般文件頁顯示：首頁（layout: home）與自訂版面都不顯示。 */
const isDocPage = computed(
  () =>
    !isContactPage.value &&
    (!frontmatter.value.layout || frontmatter.value.layout === 'doc')
)

/**
 * 目前頁面的站內路徑（不含站台 base）。
 *
 * 優先用 PageData 的 relativePath：伺服器渲染與用戶端都有值，且不受
 * cleanUrls 造成的網址差異影響。
 */
const currentPath = computed(() => {
  const relative = page.value?.relativePath
  if (!relative) return route.path
  const withoutIndex = relative.replace(/(^|\/)index\.md$/, '$1')
  if (withoutIndex === '' || withoutIndex === '/') return '/'
  return '/' + withoutIndex.replace(/\.md$/, '.html')
})

const reportHref = computed(() => withBase(buildReportLink(currentPath.value)))
</script>

<template>
  <div v-if="isDocPage" class="report-page-issue">
    <a class="report-page-issue__link" :href="reportHref">
      回報本頁問題
      <span class="report-page-issue__arrow" aria-hidden="true">→</span>
    </a>
  </div>
</template>

<style scoped>
.report-page-issue {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.35rem 0.7rem;
  margin: 2.5rem 0 0;
  padding-top: 1.2rem;
  border-top: 1px solid var(--vp-c-divider);
}

.report-page-issue__link {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.2rem 0.55rem;
  border: 1px solid var(--vp-c-border);
  border-radius: 999px;
  background: var(--vp-c-bg-alt);
  color: var(--vp-c-brand-1);
  font-size: 0.86rem;
  font-weight: 600;
  text-decoration: none;
  transition: border-color 0.2s ease, background-color 0.2s ease;
}

.report-page-issue__link:hover {
  border-color: var(--vp-c-brand-2);
  background: var(--vp-c-brand-soft);
}

.report-page-issue__link:focus-visible {
  outline: 2px solid var(--vp-c-brand-2);
  outline-offset: 2px;
}

.report-page-issue__arrow {
  font-size: 0.9em;
}
</style>
