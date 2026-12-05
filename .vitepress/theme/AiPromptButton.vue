<script setup lang="ts">
/**
 * 指南章節頂端的「複製給 AI 的提示詞」按鈕。
 *
 * 只把文字放進剪貼簿，本身不傳送任何資料。剪貼簿不可用或被拒絕時
 * （例如以 HTTP 開啟）改為顯示文字框讓讀者手動複製，不宣稱成功。
 */
import { computed, nextTick, ref, watch } from 'vue'
import { useData, useRoute } from 'vitepress'
import { buildAiPrompt, buildPageUrl } from './aiPrompt'

const route = useRoute()
const { frontmatter, page } = useData()

/** 只在 guide/ 底下的一般文件頁顯示；聯絡頁不顯示。 */
const isGuidePage = computed(
  () =>
    page.value.relativePath.startsWith('guide/') &&
    page.value.relativePath !== 'guide/contact.md' &&
    (!frontmatter.value.layout || frontmatter.value.layout === 'doc')
)

const state = ref<'idle' | 'copied' | 'manual'>('idle')
const prompt = ref('')
const box = ref<HTMLTextAreaElement | null>(null)

/** 換頁或再次點擊後，較早那次尚未完成的複製結果一律丟棄。 */
let attempt = 0

watch(
  () => route.path,
  () => {
    attempt++
    state.value = 'idle'
    prompt.value = ''
  }
)

async function copyPrompt() {
  const current = ++attempt
  state.value = 'idle'
  // 點擊當下才讀網址，用戶端換頁後仍然正確
  const text = buildAiPrompt(page.value.title, buildPageUrl(window.location))
  prompt.value = text

  let copied = false
  try {
    // 非安全環境沒有 navigator.clipboard，這裡會直接丟出例外
    await navigator.clipboard.writeText(text)
    copied = true
  } catch {
    copied = false
  }
  if (current !== attempt) return

  state.value = copied ? 'copied' : 'manual'
  if (copied) return
  await nextTick()
  box.value?.focus()
  box.value?.select()
  // 全選會捲到最後，捲回開頭讓讀者看得到標題與網址
  if (box.value) box.value.scrollTop = 0
}
</script>

<template>
  <div v-if="isGuidePage" class="ai-prompt">
    <button type="button" class="ai-prompt__button" @click="copyPrompt">
      複製給 AI 的提示詞
    </button>
    <!-- 狀態區塊常駐，螢幕閱讀器才會讀出之後填入的文字 -->
    <p class="ai-prompt__status" role="status">
      <template v-if="state === 'copied'">
        已複製。請貼到你使用的 AI，並在最後面寫下問題。
      </template>
      <template v-else-if="state === 'manual'">
        無法自動複製。請手動複製下方文字框的提示詞。
      </template>
    </p>
    <textarea
      v-if="state === 'manual'"
      ref="box"
      class="ai-prompt__box"
      aria-label="給 AI 的提示詞"
      rows="10"
      readonly
      :value="prompt"
    />
  </div>
</template>

<style scoped>
.ai-prompt {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 0.75rem;
  margin: 0 0 1.5rem;
}

.ai-prompt__button {
  padding: 0.35rem 0.8rem;
  border: 1px solid var(--vp-c-border);
  border-radius: 8px;
  background: var(--vp-c-bg-alt);
  color: var(--vp-c-brand-1);
  font-size: 0.86rem;
  font-weight: 600;
  cursor: pointer;
  transition: border-color 0.2s ease, background-color 0.2s ease;
}

.ai-prompt__button:hover {
  border-color: var(--vp-c-brand-2);
  background: var(--vp-c-brand-soft);
}

.ai-prompt__button:focus-visible,
.ai-prompt__box:focus-visible {
  outline: 2px solid var(--vp-c-brand-2);
  outline-offset: 2px;
}

.ai-prompt__status {
  margin: 0;
  color: var(--vp-c-text-2);
  font-size: 0.85rem;
  line-height: 1.6;
}

.ai-prompt__box {
  box-sizing: border-box;
  width: 100%;
  padding: 0.55rem 0.65rem;
  border: 1px solid var(--vp-c-border);
  border-radius: 8px;
  background: var(--vp-c-bg-alt);
  color: var(--vp-c-text-1);
  font-family: inherit;
  font-size: 0.9rem;
  line-height: 1.6;
  resize: vertical;
}
</style>
