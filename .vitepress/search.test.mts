/**
 * search.mts 的獨立測試，直接跑：node .vitepress/search.test.mts
 */
import assert from 'node:assert/strict'
import MiniSearch from 'minisearch'
import { searchOptions, tokenize } from './search.mts'

// 與瀏覽器端相同：由 toString() 的結果重建，函式若引用外部變數會在這裡失敗
const revive = <T>(fn: T): T => new Function(`return ${String(fn)}`)()

const options = { fields: ['text'], tokenize: revive(tokenize) }
const built = new MiniSearch(options)
built.addAll(
  [
    '登入體驗與開機自動啟動',
    '切換注音輸入法',
    'DHCP 保留 192.168.1.190 給 WK-01',
    'VirtualBox 建置虛擬機',
    '密碼 Skills@2025',
    '閘道 192.168.1.254'
  ].map((text, id) => ({ id, text }))
)

const index = MiniSearch.loadJSON(JSON.stringify(built), {
  ...options,
  searchOptions: {
    prefix: true,
    ...searchOptions,
    fuzzy: revive(searchOptions.fuzzy)
  }
})

const ids = (query: string) =>
  index
    .search(query)
    .map((result) => result.id)
    .sort()

const cases: [string, number[]][] = [
  ['體驗', [0]],
  ['注音', [1]],
  ['音', [1]],
  ['虛擬機', [3]],
  ['自動啟動', [0]],
  ['DHCP保留', [2]],
  ['dhcp', [2]],
  ['Virtual', [3]],
  ['WK-01', [2]],
  ['192.168.1.190', [2]],
  ['192.168', [2, 5]],
  ['Skills@2025', [4]],
  ['體驗注音', []],
  ['不存在', []]
]

for (const [query, expected] of cases) {
  assert.deepEqual(ids(query), expected, query)
}

console.log(`search.test: ${cases.length} cases passed`)
