/**
 * aiPrompt.ts 的獨立測試，直接跑：node .vitepress/theme/aiPrompt.test.mts
 * （Node 22.18 以上可以直接執行 TypeScript。）
 */
import assert from 'node:assert/strict'
import { buildAiPrompt, buildPageUrl, listChapters } from './aiPrompt.ts'

// 查詢字串與 hash 不可帶進網址；子路徑要保留
const url = buildPageUrl(
  new URL('http://example.test:8080/gongkesai6-114/?a=1#b')
)
assert.equal(url, 'http://example.test:8080/gongkesai6-114/')

// 只收指南章節；信箱等其他側欄項目不算
const chapters = listChapters(
  [
    { items: [{ text: 'IIS', link: '/guide/iis' }] },
    { items: [{ text: 'mail', link: 'mailto:a@example.test' }] }
  ],
  url
)
assert.deepEqual(chapters, [{ text: 'IIS', url: `${url}guide/iis.html` }])

const prompt = buildAiPrompt('指南名稱', url, chapters)
assert.ok(prompt.includes('指南：指南名稱\n'))
assert.ok(prompt.includes(`首頁：${url}\n`))
assert.ok(prompt.includes(`- IIS：${url}guide/iis.html\n`))
assert.ok(!prompt.includes('sitemap'))
assert.ok(prompt.includes('讀不到'))
assert.ok(prompt.includes('家教'))
assert.ok(prompt.includes('由 AI 生成，可能有錯誤'))
// 貼上即可送出，不留空白欄位要讀者填
assert.ok(!prompt.includes('我的問題'))

console.log('aiPrompt.test.mts: all assertions passed')
