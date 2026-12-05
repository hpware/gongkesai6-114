/**
 * 本機搜尋（MiniSearch）的斷詞與比對設定。
 *
 * 預設斷詞只以空白與標點切割，中文整句會變成一個詞，只有從句首打起才找得到。
 *
 * 注意：VitePress 以 toString() 把這裡的函式送到瀏覽器重建，所以每個函式都
 * 必須自給自足，不可引用函式外的任何常數或函式。
 */

/**
 * 建索引（有 fieldName）與查詢（沒有 fieldName）共用的斷詞：
 * - 中日文：索引收單字與相鄰雙字；查詢用雙字（只打一個字時用單字）。
 * - 其他：以空白、標點、符號切割。
 */
export const tokenize = (text: string, fieldName?: string): string[] =>
  text
    .split(/([\p{sc=Han}\p{sc=Bopomofo}\p{sc=Hiragana}\p{sc=Katakana}]+)/u)
    .flatMap((part, i) => {
      // split 的擷取群組：奇數位置是中日文連續字串
      if (i % 2 === 0) return part.split(/[\s\p{Z}\p{P}\p{S}]+/u).filter(Boolean)
      const chars = Array.from(part)
      const pairs = chars.slice(1).map((char, j) => chars[j] + char)
      if (fieldName !== undefined) return chars.concat(pairs)
      return pairs.length ? pairs : chars
    })

export const searchOptions = {
  // 每個詞都要出現，否則「192.168.1.190」這類查詢會因為「1」而幾乎全部命中
  combineWith: 'AND' as const,
  // 只對較長的英文單字容錯；數字與中文要精確
  fuzzy: (term: string) => (/^[a-z]{4,}$/.test(term) ? 0.2 : false)
}
