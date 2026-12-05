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

export function buildAiPrompt(title: string, url: string): string {
  return [
    `請閱讀「${title}」這個網頁，再協助我解決最後面的問題。`,
    `網址：${url}`,
    '',
    '注意事項：',
    '1. 請先實際讀取上面的網址，再依頁面內容回答。',
    '2. 如果你無法讀取這個網址，請直接告訴我，不要猜測頁面內容。',
    '3. 這份指南由 AI 生成，可能有錯誤；發現有疑慮的步驟或指令，請指出來。',
    '',
    '我的問題：',
    ''
  ].join('\n')
}
