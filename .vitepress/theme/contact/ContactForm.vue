<script setup lang="ts">
/**
 * 聯絡表單。
 *
 * 網站是純靜態檔案，沒有任何後端：這個表單只會「組出」一封郵件的內容，
 * 交給訪客自己的郵件程式，實際按下「傳送」的人還是訪客。因此任何狀態
 * 訊息都不可以說「已送出」。
 */
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vitepress'
import {
  CONTACT_CATEGORIES,
  CONTACT_EMAIL,
  MAX_MAILTO_LENGTH,
  buildCopyText,
  buildMailtoUrl,
  isMailtoUrlTooLong,
  normalizePagePath,
  readPageFromSearch
} from './message'

const route = useRoute()

const category = ref('')
const page = ref('')
const description = ref('')
const person = ref('')

/** 上次從 ?page= 套用的值，避免使用者手動改過後又被覆蓋。 */
let lastAppliedPage = ''

const copyState = ref<'idle' | 'copied' | 'manual'>('idle')
const copyNote = ref('')
const descriptionError = ref('')
const mailOpened = ref(false)
const manualBox = ref<HTMLTextAreaElement | null>(null)

const draft = computed(() => ({
  category: category.value,
  page: page.value,
  description: description.value,
  name: person.value
}))

const mailtoUrl = computed(() => buildMailtoUrl(draft.value))
const copyText = computed(() => buildCopyText(draft.value))
const tooLong = computed(() => isMailtoUrlTooLong(mailtoUrl.value))

/** 把網址列的 ?page= 讀進「相關頁面」欄位（只在瀏覽器端執行）。 */
function applyQuery() {
  if (typeof window === 'undefined') return
  const candidate = normalizePagePath(readPageFromSearch(window.location.search))
  const editable = page.value === '' || page.value === lastAppliedPage
  if (candidate && editable) {
    page.value = candidate
    lastAppliedPage = candidate
  }
}

onMounted(applyQuery)
watch(() => route.path, applyQuery)

/** 表單送出的處理：檢查必填，然後把 mailto: 交給瀏覽器。 */
function openMailApp() {
  descriptionError.value = ''
  if (!description.value.trim()) {
    descriptionError.value = '請先填寫問題說明。'
    return
  }
  if (typeof document === 'undefined') return

  // 用暫時的連結點擊，比直接改 location 更不容易影響瀏覽紀錄。
  const link = document.createElement('a')
  link.href = mailtoUrl.value
  link.rel = 'noopener'
  link.style.display = 'none'
  document.body.appendChild(link)
  link.click()
  link.remove()
  mailOpened.value = true
}

/** 舊瀏覽器／非 HTTPS 環境的複製後援。 */
function legacyCopy(text: string): boolean {
  if (typeof document === 'undefined') return false
  const box = document.createElement('textarea')
  box.value = text
  box.setAttribute('readonly', '')
  box.style.position = 'fixed'
  box.style.top = '-1000px'
  box.style.opacity = '0'
  document.body.appendChild(box)
  box.select()
  let ok = false
  try {
    ok = document.execCommand('copy')
  } catch {
    ok = false
  }
  box.remove()
  return ok
}

async function copyMessage() {
  const text = copyText.value
  const hasClipboardApi =
    typeof navigator !== 'undefined' &&
    typeof navigator.clipboard?.writeText === 'function'

  if (hasClipboardApi) {
    try {
      await navigator.clipboard.writeText(text)
      copyState.value = 'copied'
      copyNote.value =
        '已複製到剪貼簿，請貼至郵件中並寄給 edu@yuanhau.com。'
      return
    } catch {
      // 權限被拒或瀏覽器限制，往下試舊方法。
    }
  }

  if (legacyCopy(text)) {
    copyState.value = 'copied'
    copyNote.value =
      '已複製到剪貼簿，請貼至郵件中並寄給 edu@yuanhau.com。'
    return
  }

  copyState.value = 'manual'
  copyNote.value = hasClipboardApi
    ? '瀏覽器拒絕網站寫入剪貼簿。下方已顯示完整訊息，請按「全選」後自行複製。'
    : '目前環境不允許網站直接寫入剪貼簿（例如以 HTTP 而非 HTTPS 開啟）。下方已顯示完整訊息，請按「全選」後自行複製。'
  await nextTick()
  manualBox.value?.focus()
  manualBox.value?.select()
}

function selectManualText() {
  manualBox.value?.focus()
  manualBox.value?.select()
}
</script>

<template>
  <form class="contact-form" novalidate @submit.prevent="openMailApp">
    <div class="contact-form__field">
      <label class="contact-form__label" for="contact-category">問題類別</label>
      <select id="contact-category" v-model="category" class="contact-form__input">
        <option value="">請選擇（可不選）</option>
        <option v-for="item in CONTACT_CATEGORIES" :key="item" :value="item">
          {{ item }}
        </option>
      </select>
    </div>

    <div class="contact-form__field">
      <label class="contact-form__label" for="contact-page">相關頁面</label>
      <input
        id="contact-page"
        v-model="page"
        class="contact-form__input"
        type="text"
        inputmode="url"
        autocomplete="off"
        spellcheck="false"
        placeholder="/guide/iis.html"
        aria-describedby="contact-page-hint"
      />
      <p id="contact-page-hint" class="contact-form__hint">
        從各章底部的「回報本頁問題」進來時會自動填入。
      </p>
    </div>

    <div class="contact-form__field">
      <label class="contact-form__label" for="contact-description">
        問題說明 <span class="contact-form__required">（必填）</span>
      </label>
      <textarea
        id="contact-description"
        v-model="description"
        class="contact-form__input contact-form__textarea"
        rows="7"
        required
        aria-required="true"
        placeholder="例如：第 3 步的指令出現錯誤訊息"
        aria-describedby="contact-description-hint"
        :aria-invalid="descriptionError ? 'true' : 'false'"
        @input="descriptionError = ''"
      />
      <p id="contact-description-hint" class="contact-form__hint">
        請簡述操作步驟、實際看到的畫面或錯誤訊息，以及原本預期的結果。
      </p>
      <p v-if="descriptionError" class="contact-form__error" role="alert">
        {{ descriptionError }}
      </p>
    </div>

    <div class="contact-form__field">
      <label class="contact-form__label" for="contact-name">稱呼（選填）</label>
      <input
        id="contact-name"
        v-model="person"
        class="contact-form__input"
        type="text"
        autocomplete="name"
        placeholder="可留空"
      />
    </div>

    <div class="contact-form__actions">
      <button class="contact-form__button contact-form__button--primary" type="submit">
        開啟郵件程式
      </button>
      <button
        class="contact-form__button"
        type="button"
        @click="copyMessage"
      >
        複製訊息內容
      </button>
    </div>

    <p v-if="tooLong" class="contact-form__warning" role="status">
      訊息過長，部分郵件程式可能截斷或無法開啟。請改按「複製訊息內容」，再貼至郵件中寄給 {{ CONTACT_EMAIL }}。
    </p>

    <p v-if="mailOpened" class="contact-form__status" role="status">
      已嘗試開啟郵件程式，請在郵件程式中按下「傳送」。若沒有反應，請改按「複製訊息內容」。
    </p>

    <p
      v-if="copyNote"
      class="contact-form__status"
      :class="{ 'contact-form__status--warn': copyState === 'manual' }"
      role="status"
    >
      {{ copyNote }}
    </p>

    <div v-if="copyState === 'manual'" class="contact-form__manual">
      <label class="contact-form__label" for="contact-manual">完整訊息（請手動複製）</label>
      <textarea
        id="contact-manual"
        ref="manualBox"
        class="contact-form__input contact-form__textarea"
        rows="10"
        readonly
        :value="copyText"
      />
      <button class="contact-form__button" type="button" @click="selectManualText">
        全選
      </button>
    </div>

  </form>
</template>

<style scoped>
.contact-form {
  margin: 1.5rem 0 2rem;
  padding: 1.25rem 1.25rem 1.1rem;
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  background: var(--vp-c-bg-alt);
}

.contact-form__field {
  margin-bottom: 1.1rem;
}

.contact-form__label {
  display: block;
  margin-bottom: 0.35rem;
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--vp-c-text-1);
}

.contact-form__required {
  font-weight: 500;
  color: var(--vp-c-danger-1);
}

.contact-form__input {
  display: block;
  width: 100%;
  box-sizing: border-box;
  padding: 0.55rem 0.65rem;
  border: 1px solid var(--vp-c-border);
  border-radius: 8px;
  background: var(--vp-c-bg);
  color: var(--vp-c-text-1);
  font-size: 0.95rem;
  font-family: inherit;
  line-height: 1.6;
}

.contact-form__input:focus-visible {
  outline: 2px solid var(--vp-c-brand-2);
  outline-offset: 1px;
  border-color: var(--vp-c-brand-2);
}

.contact-form__textarea {
  resize: vertical;
  min-height: 6rem;
}

.contact-form__hint {
  margin: 0.35rem 0 0;
  font-size: 0.8rem;
  line-height: 1.6;
  color: var(--vp-c-text-2);
}

.contact-form__error {
  margin: 0.4rem 0 0;
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--vp-c-danger-1);
}

.contact-form__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
  margin: 1.2rem 0 0.6rem;
}

.contact-form__button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0.55rem 1rem;
  border: 1px solid var(--vp-c-border);
  border-radius: 8px;
  background: var(--vp-c-bg);
  color: var(--vp-c-text-1);
  font-size: 0.92rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  transition: border-color 0.2s ease, background-color 0.2s ease;
}

.contact-form__button:hover {
  border-color: var(--vp-c-brand-2);
  color: var(--vp-c-brand-1);
}

.contact-form__button:focus-visible {
  outline: 2px solid var(--vp-c-brand-2);
  outline-offset: 2px;
}

.contact-form__button--primary {
  border-color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-1);
  /* 亮色模式是深青底，暗色模式是亮青底；用背景色反轉字色才都有足夠對比。 */
  color: var(--vp-c-bg);
}

.contact-form__button--primary:hover {
  border-color: var(--vp-c-brand-2);
  background: var(--vp-c-brand-2);
  color: var(--vp-c-bg);
}

.contact-form__warning,
.contact-form__status {
  margin: 0.75rem 0 0;
  padding: 0.6rem 0.75rem;
  border-radius: 8px;
  font-size: 0.85rem;
  line-height: 1.65;
}

.contact-form__warning {
  border: 1px solid var(--vp-c-warning-1);
  background: var(--vp-c-warning-soft);
  color: var(--vp-c-text-1);
}

.contact-form__status {
  border: 1px solid var(--vp-c-tip-1);
  background: var(--vp-c-tip-soft);
  color: var(--vp-c-text-1);
}

.contact-form__status--warn {
  border-color: var(--vp-c-warning-1);
  background: var(--vp-c-warning-soft);
}

.contact-form__manual {
  margin-top: 0.8rem;
}

.contact-form__manual .contact-form__button {
  margin-top: 0.5rem;
}

@media (max-width: 640px) {
  .contact-form {
    padding: 1rem 0.9rem 0.9rem;
  }

  .contact-form__actions .contact-form__button {
    flex: 1 1 100%;
  }
}
</style>
