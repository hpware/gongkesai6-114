/**
 * 聯絡表單的訊息組裝邏輯。
 *
 * 這個模組刻意不碰 DOM、不碰 window，只做「把欄位內容變成郵件主旨、內文與
 * mailto: 網址」這件單純的事，因此可以在 Node 裡單獨測試（見 message.test.mts）。
 *
 * 網站是純靜態檔案，沒有後端：mailto: 只是把內容交給訪客自己的郵件程式，
 * 有沒有送出去是由訪客在郵件程式裡決定的。
 */

/** 本站唯一公開的聯絡信箱。 */
export const CONTACT_EMAIL = 'edu@yuanhau.com'

/** 問題類別選項；直接以字串當作選項值，方便寫進郵件內文。 */
export const CONTACT_CATEGORIES = [
  '內容有誤（步驟或指令不正確）',
  '內容過時（與目前版本或畫面不符）',
  '連結或圖片失效',
  '錯字、標點或排版問題',
  '網站功能異常',
  '其他／不確定'
] as const

export type ContactCategory = (typeof CONTACT_CATEGORIES)[number]

/**
 * mailto: 網址的建議長度上限（字元）。
 *
 * RFC 6068 沒有規定長度，但常見的郵件程式與作業系統（Windows 的
 * ShellExecute、舊版瀏覽器）大約在 2000 字元上下就會截斷或直接忽略，
 * 而且中文經過 encodeURIComponent 之後每個字會膨脹成 9 個字元
 * （%E5%B7%A5…）。這裡取保守值，超過就請訪客改用「複製訊息內容」。
 */
export const MAX_MAILTO_LENGTH = 2000

/** 相關頁面欄位（通常來自 ?page= 參數）的長度上限。 */
const MAX_PAGE_FIELD_LENGTH = 200

export interface ContactDraft {
  category: string
  page: string
  description: string
  name: string
}

/** 把各種換行寫法統一成郵件慣用的 CRLF。 */
export function toCrlf(text: string): string {
  return text.replace(/\r\n?/g, '\n').replace(/\n/g, '\r\n')
}

/**
 * 清理並驗證 ?page= 帶進來的頁面路徑。
 *
 * 只接受以單一斜線開頭的站內路徑；其他內容（空字串、`javascript:`、
 * `//evil.example`、含控制字元或空白）一律視為沒有提供，避免把奇怪的
 * 字串塞進欄位或郵件內文。
 */
export function normalizePagePath(raw: string | null | undefined): string {
  if (!raw) return ''
  const cleaned = raw
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .trim()
    .slice(0, MAX_PAGE_FIELD_LENGTH)
  if (!cleaned.startsWith('/')) return ''
  if (cleaned.startsWith('//')) return ''
  if (/\s/.test(cleaned)) return ''
  return cleaned
}

/**
 * 從網址查詢字串讀出 `page` 參數的原始值。
 *
 * 這裡刻意不用 URLSearchParams：它會把 `+` 解讀成空白，但我們在產生連結時
 * 用 encodeURIComponent，`+` 應該被當成路徑裡的一般字元。
 */
export function readPageFromSearch(search: string | null | undefined): string {
  if (!search) return ''
  const query = search.startsWith('?') ? search.slice(1) : search
  for (const part of query.split('&')) {
    if (!part) continue
    const eq = part.indexOf('=')
    const key = eq === -1 ? part : part.slice(0, eq)
    if (key !== 'page') continue
    const raw = eq === -1 ? '' : part.slice(eq + 1)
    try {
      return decodeURIComponent(raw)
    } catch {
      return ''
    }
  }
  return ''
}

/** 產生「回報本頁問題」的連結網址（只帶 page 參數）。 */
export function buildReportLink(
  pagePath: string,
  contactPath = '/guide/contact.html'
): string {
  return `${contactPath}?page=${encodeURIComponent(pagePath)}`
}

/** 郵件主旨：短、可辨識，不把長網址塞進去。 */
export function buildSubject(draft: ContactDraft): string {
  const category = draft.category.trim() || '問題回報'
  return `[工科賽 114 指南] ${category}`
}

/** 郵件內文；一律使用 CRLF 換行。 */
export function buildBody(draft: ContactDraft): string {
  const category = draft.category.trim() || '未指定'
  const page = draft.page.trim() || '未指定'
  const name = draft.name.trim() || '未填寫'
  const description = draft.description.trim() || '（未填寫）'

  const lines = [
    `類別：${category}`,
    `相關頁面：${page}`,
    `回報者：${name}`,
    '',
    '問題說明：',
    description
  ]

  return toCrlf(lines.join('\n'))
}

/**
 * 組出 mailto: 網址。
 *
 * 用 encodeURIComponent 而不是 URLSearchParams：後者會把空白變成 `+`，
 * 有些郵件程式會把 `+` 原樣留在內文裡。
 */
export function buildMailtoUrl(
  draft: ContactDraft,
  email: string = CONTACT_EMAIL
): string {
  const to = (email || CONTACT_EMAIL).trim()
  const subject = encodeURIComponent(buildSubject(draft))
  const body = encodeURIComponent(buildBody(draft))
  return `mailto:${to}?subject=${subject}&body=${body}`
}

/** 網址是否長到可能被郵件程式截斷。 */
export function isMailtoUrlTooLong(
  url: string,
  max: number = MAX_MAILTO_LENGTH
): boolean {
  return url.length > max
}

/**
 * 「複製訊息內容」要放進剪貼簿的純文字：加上收件者與主旨，
 * 讓訪客可以直接貼進網頁信箱（Gmail、Outlook 網頁版等）。
 */
export function buildCopyText(
  draft: ContactDraft,
  email: string = CONTACT_EMAIL
): string {
  const to = (email || CONTACT_EMAIL).trim()
  return toCrlf(
    `收件者：${to}\n主旨：${buildSubject(draft)}\n\n${buildBody(draft)}`
  )
}
