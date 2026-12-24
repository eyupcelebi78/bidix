// "1-3, 5, 8-" gibi sayfa aralıklarını okur ve geri yazar (sayfalar 1'den başlar).

export type RangeResult = { pages: number[]; error: string | null }

/**
 * Desteklenen yazımlar: "5", "1-3", "8-" (8'den sona), "-4" (baştan 4'e), "son" / "son-2".
 * Ayraç: virgül, noktalı virgül ya da boşluk. Sonuç sıralı ve tekrarsızdır.
 */
export function parseRange(input: string, total: number): RangeResult {
  const text = input.trim().toLocaleLowerCase('tr-TR').replace(/[–—]/g, '-').replace(/\s*-\s*/g, '-')
  if (!text) return { pages: [], error: null }
  const set = new Set<number>()
  const num = (s: string): number | null => {
    s = s.trim()
    if (s === 'son') return total
    const m = s.match(/^son\s*-\s*(\d+)$/)
    if (m) return total - Number(m[1])
    return /^\d+$/.test(s) ? Number(s) : null
  }
  for (const part of text.split(/[,;\s]+/).filter(Boolean)) {
    let a: number | null, b: number | null
    const dash = part.match(/^(son-\d+|[^-]*)-(.*)$/)
    if (dash && !/^son-\d+$/.test(part)) {
      a = dash[1] === '' ? 1 : num(dash[1])
      b = dash[2] === '' ? total : num(dash[2])
    } else {
      a = b = num(part)
    }
    if (a == null || b == null) return { pages: [], error: `“${part}” anlaşılamadı. Örnek: 1-3, 5, 8-` }
    if (a < 1 || b < 1) return { pages: [], error: `“${part}”: sayfa numaraları 1'den başlar.` }
    if (a > total || b > total) return { pages: [], error: `“${part}”: belgede ${total} sayfa var.` }
    if (a > b) [a, b] = [b, a]
    for (let i = a; i <= b; i++) set.add(i)
  }
  return { pages: [...set].sort((x, y) => x - y), error: null }
}

/** [1,2,3,5,8,9,10] → "1-3, 5, 8-10" */
export function formatRange(pages: number[]): string {
  const s = [...new Set(pages)].sort((a, b) => a - b)
  const out: string[] = []
  for (let i = 0; i < s.length; i++) {
    let j = i
    while (j + 1 < s.length && s[j + 1] === s[j] + 1) j++
    out.push(j > i ? `${s[i]}-${s[j]}` : `${s[i]}`)
    i = j
  }
  return out.join(', ')
}
