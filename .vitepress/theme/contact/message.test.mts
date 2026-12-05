/**
 * message.ts 的獨立測試，直接跑：node .vitepress/theme/contact/message.test.mts
 * （Node 22 以上可以直接執行 TypeScript；本機為 Node 26。）
 */
import assert from 'node:assert/strict'
import {
  CONTACT_EMAIL,
  buildBody,
  buildCopyText,
  buildMailtoUrl,
  buildReportLink,
  buildSubject,
  isMailtoUrlTooLong,
  normalizePagePath,
  readPageFromSearch,
  toCrlf
} from './message.ts'

const draft = {
  category: '內容有誤（步驟或指令不正確）',
  page: '/guide/iis.html',
  description: '第二步的指令貼上後出現錯誤。\n請確認是否要加 -Force。',
  name: '測試者'
}

// 收件者就只有那一個公開信箱
assert.equal(CONTACT_EMAIL, 'edu@yuanhau.com')
assert.ok(buildMailtoUrl(draft).startsWith('mailto:edu@yuanhau.com?'))

// 畫面拿掉的空白不應留在主旨裡
assert.equal(buildSubject({ ...draft, category: '  ' }), '[工科賽 114 指南] 問題回報')

// 內文使用 CRLF，且不能有單獨的 LF
const body = buildBody(draft)
assert.ok(body.includes('\r\n'))
assert.ok(!/[^\r]\n/.test(body), 'body 內不可出現單獨的 LF')

// 主旨與內文都要 encodeURIComponent；空白必須是 %20 而不是 +
const url = buildMailtoUrl(draft)
assert.ok(url.includes('%20'), '空白應編碼為 %20')
assert.ok(!url.includes('+'), '不可使用 URLSearchParams 的 + 編碼')
assert.ok(url.includes('%E5%B7%A5%E7%A7%91%E8%B3%BD'), '中文應以 UTF-8 百分比編碼')
// 網址中每個 & 都只能是參數分隔（我們沒有未編碼的 &）
assert.equal(url.split('&').length, 2, '只應有 subject 與 body 兩個參數')

// 長度判斷：短網址不算過長，長內文要算過長
assert.equal(isMailtoUrlTooLong(url), false)
const longDraft = { ...draft, description: '這是一段很長的說明。'.repeat(200) }
assert.equal(isMailtoUrlTooLong(buildMailtoUrl(longDraft)), true)

// CRLF 正規化：LF、CR、CRLF 都變成 CRLF
assert.equal(toCrlf('a\nb\rc\r\nd'), 'a\r\nb\r\nc\r\nd')

// ?page= 只接受乾淨的站內路徑
assert.equal(normalizePagePath('/guide/iis.html'), '/guide/iis.html')
assert.equal(normalizePagePath(undefined), '')
assert.equal(normalizePagePath(''), '')
assert.equal(normalizePagePath('javascript:alert(1)'), '')
assert.equal(normalizePagePath('//evil.example/x'), '')
assert.equal(normalizePagePath('/guide/iis.html" onclick="x'), '')
assert.equal(normalizePagePath('/guide/iis.html\n<script>'), '/guide/iis.html<script>')
assert.equal(normalizePagePath('/guide/' + 'a'.repeat(500)).length, 200)

// 複製文字包含收件者與主旨，方便貼進網頁信箱
const copy = buildCopyText(draft)
assert.ok(copy.startsWith('收件者：edu@yuanhau.com\r\n主旨：'))
assert.ok(copy.includes('問題說明：'))

// 從查詢字串讀 ?page=
assert.equal(readPageFromSearch('?page=%2Fguide%2Fiis.html'), '/guide/iis.html')
assert.equal(readPageFromSearch('?a=1&page=%2Fguide%2Fdns.html&b=2'), '/guide/dns.html')
assert.equal(readPageFromSearch('?page=100%25'), '100%')
assert.equal(readPageFromSearch('?page=%E0%A4%A'), '')
assert.equal(readPageFromSearch('?pages=x'), '')
assert.equal(readPageFromSearch(''), '')
assert.equal(readPageFromSearch(undefined), '')

// 回報連結一定要帶上目前頁面，且編碼過
assert.equal(
  buildReportLink('/guide/iis.html'),
  '/guide/contact.html?page=%2Fguide%2Fiis.html'
)
assert.equal(buildReportLink('/'), '/guide/contact.html?page=%2F')

// 空草稿也要能產生可用的網址
const empty = buildMailtoUrl({ category: '', page: '', description: '', name: '' })
assert.ok(empty.startsWith('mailto:edu@yuanhau.com?subject='))

console.log('message.test.mts: all assertions passed')
