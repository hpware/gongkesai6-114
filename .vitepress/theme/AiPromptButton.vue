<script setup lang="ts">
/**
 * 首頁的「複製給 AI 的提示詞」按鈕。
 *
 * 只把文字放進剪貼簿，本身不傳送任何資料。剪貼簿不可用或被拒絕時
 * （例如以 HTTP 開啟）改為顯示文字框讓讀者手動複製，不宣稱成功。
 */
import { nextTick, ref } from 'vue'
import { useData } from 'vitepress'
import { buildAiPrompt, buildPageUrl, listChapters } from './aiPrompt'

const { site, theme } = useData()

const state = ref<'idle' | 'copied' | 'manual'>('idle')
const prompt = ref('')
const box = ref<HTMLTextAreaElement | null>(null)

/** 再次點擊後，較早那次尚未完成的複製結果一律丟棄。 */
let attempt = 0

async function copyPrompt() {
  const current = ++attempt
  state.value = 'idle'
  // 點擊當下才讀網址，掛在任何主機或子路徑都正確
  const home = buildPageUrl(window.location)
  const text = buildAiPrompt(
    site.value.title,
    home,
    listChapters(theme.value.sidebar, home)
  )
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
  <div class="ai-prompt" :class="{ 'ai-prompt--manual': state === 'manual' }">
    <div class="ai-prompt__row">
      <button type="button" class="ai-prompt__button" @click="copyPrompt">
        複製 AI 家教提示詞
      </button>
      <!-- 狀態區塊常駐，螢幕閱讀器才會讀出之後填入的文字 -->
      <p class="ai-prompt__status" role="status">
        <template v-if="state === 'copied'">已複製，貼給你的 AI 即可。</template>
        <template v-else-if="state === 'manual'">
          無法自動複製。請手動複製下方文字框的提示詞。
        </template>
      </p>
    </div>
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
/* 與首頁的 .actions 排在同一列；間距比照 VPHero 的 6px 內縮 */
.ai-prompt {
  margin: -6px;
  padding: 30px 6px 6px;
}

/* .actions 在寬螢幕的 padding-top 是 32px */
@media (min-width: 640px) {
  .ai-prompt {
    padding-top: 38px;
  }
}

.ai-prompt__row {
  position: relative;
}

/* 與 VPButton（medium、alt）相同的外觀 */
.ai-prompt__button {
  display: inline-block;
  border: 1px solid var(--vp-button-alt-border);
  border-radius: 20px;
  padding: 0 20px;
  line-height: 38px;
  font-size: 14px;
  font-weight: 600;
  white-space: nowrap;
  color: var(--vp-button-alt-text);
  background: var(--vp-button-alt-bg);
  cursor: pointer;
  transition: color 0.25s, border-color 0.25s, background-color 0.25s;
}

.ai-prompt__button:hover {
  border-color: var(--vp-button-alt-hover-border);
  color: var(--vp-button-alt-hover-text);
  background: var(--vp-button-alt-hover-bg);
}

.ai-prompt__button:focus-visible,
.ai-prompt__box:focus-visible {
  outline: 2px solid var(--vp-c-brand-2);
  outline-offset: 2px;
}

/* 浮在按鈕下方，出現時按鈕不會移位 */
.ai-prompt__status {
  position: absolute;
  top: 100%;
  left: 12px;
  margin: 4px 0 0;
  white-space: nowrap;
  color: var(--vp-c-text-2);
  font-size: 13px;
  line-height: 1.6;
}

.ai-prompt--manual {
  flex: 0 0 100%;
}

.ai-prompt--manual .ai-prompt__status {
  position: static;
  white-space: normal;
}

.ai-prompt__box {
  box-sizing: border-box;
  width: 100%;
  margin-top: 8px;
  padding: 0.55rem 0.65rem;
  border: 1px solid var(--vp-c-border);
  border-radius: 8px;
  background: var(--vp-c-bg-alt);
  color: var(--vp-c-text-1);
  font-family: inherit;
  font-size: 0.9rem;
  line-height: 1.6;
  text-align: left;
  resize: vertical;
}

@media (max-width: 639px) {
  .ai-prompt {
    padding-top: 18px;
  }
}
</style>
