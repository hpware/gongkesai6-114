/**
 * aiPrompt.ts 的獨立測試，直接跑：node .vitepress/theme/aiPrompt.test.mts
 * （Node 22.18 以上可以直接執行 TypeScript。）
 */
import assert from 'node:assert/strict'
import { buildAiPrompt, buildPageUrl } from './aiPrompt.ts'

// 查詢字串與 hash 不可帶進網址；子路徑要保留
const url = buildPageUrl(
  new URL('http://example.test:8080/gongkesai6-114/guide/iis.html?a=1#b')
)
assert.equal(url, 'http://example.test:8080/gongkesai6-114/guide/iis.html')

const prompt = buildAiPrompt('IIS 與 HTTPS 網站', url)
assert.ok(prompt.includes('「IIS 與 HTTPS 網站」'))
assert.ok(prompt.includes(`網址：${url}\n`))
assert.ok(prompt.includes('無法讀取'))
assert.ok(prompt.includes('由 AI 生成，可能有錯誤'))
// 最後留給讀者打字
assert.ok(prompt.endsWith('我的問題：\n'))

console.log('aiPrompt.test.mts: all assertions passed')
