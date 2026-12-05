/**
 * 「複製給 AI 的提示詞」的文字組裝。不碰 DOM，可在 Node 裡單獨測試
 * （見 aiPrompt.test.mts）。
 */

/**
 * 頁面的公開網址：只取 origin 與 pathname，不帶查詢字串與 hash，
 * 因此換主機或掛在子路徑下都適用。
 */
export function buildPageUrl(location: {
  origin: string
  pathname: string
}): string {
  return location.origin + location.pathname
}

/** 讓 AI 當家教：重點是讓讀者理解自己在做什麼，而不是代打指令。 */
export function buildAiPrompt(title: string, url: string): string {
  return [
    '請當我的實作家教，用繁體中文（台灣用語）幫我理解下面這份指南，讓我知道自己到底在做什麼，而不是只照著打指令。',
    '',
    `指南：${title}`,
    `首頁：${url}`,
    `各章節網址清單：${new URL('sitemap.xml', url).href}`,
    '',
    '請這樣帶我：',
    '1. 先讀取指南；如果讀不到，直接告訴我，不要猜內容。',
    '2. 先問我想學哪一章、目前懂多少。',
    '3. 一次只講一步：這一步在做什麼、為什麼需要、指令和設定各部分代表什麼、做錯會發生什麼事。',
    '4. 每一步講完先問我一個小問題，確認我懂了再繼續。',
    '5. 這份指南由 AI 生成，可能有錯誤；看到可疑的步驟或指令請指出來。',
    ''
  ].join('\n')
}
