// Instagram içerik taslaklarının yapısı (günlük rehber görevi doldurur, panel önizler).

export type CarouselSpec = {
  kind: 'carousel'
  series_no?: number
  title: string
  /** Başlıkta vurgulanacak kelime(ler) — başlığın içinde aynen geçmeli */
  highlight?: string
  subtitle?: string
  slides: { heading: string; body: string }[]
  cta?: string
}

export type ReelSpec = {
  kind: 'reel'
  series_no?: number
  /** Kapak başlığı: en fazla ~5 kelime */
  cover_title: string
  cover_highlight?: string
  hook: string
  hook_highlight?: string
  tips: string[]
  cta?: string
  /** assets/ig-music içindeki parça adı (sabah, odak, ferah, akis) */
  music?: string
}

export type IgSpec = CarouselSpec | ReelSpec

export const ACCENTS = ['#34d399', '#fbbf24', '#38bdf8', '#f472b6', '#a3e635', '#fb923c'] as const

/** Rehber adresine göre sabit bir vurgu rengi seçer (her konu kendi renginde). */
export function accentFor(key: string): string {
  let h = 0
  for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return ACCENTS[h % ACCENTS.length]
}

export function parseSpec(raw: unknown): IgSpec | null {
  if (!raw || typeof raw !== 'object') return null
  const s = raw as Record<string, unknown>
  const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '')
  if (s.kind === 'carousel') {
    const slides = Array.isArray(s.slides)
      ? s.slides
          .map((x) => ({ heading: str((x as Record<string, unknown>)?.heading), body: str((x as Record<string, unknown>)?.body) }))
          .filter((x) => x.heading)
          .slice(0, 8)
      : []
    if (!str(s.title) || slides.length === 0) return null
    return {
      kind: 'carousel',
      series_no: typeof s.series_no === 'number' ? s.series_no : undefined,
      title: str(s.title),
      highlight: str(s.highlight) || undefined,
      subtitle: str(s.subtitle) || undefined,
      slides,
      cta: str(s.cta) || undefined,
    }
  }
  if (s.kind === 'reel') {
    const tips = Array.isArray(s.tips) ? s.tips.map(str).filter(Boolean).slice(0, 4) : []
    if (!str(s.cover_title) || !str(s.hook) || tips.length === 0) return null
    return {
      kind: 'reel',
      series_no: typeof s.series_no === 'number' ? s.series_no : undefined,
      cover_title: str(s.cover_title),
      cover_highlight: str(s.cover_highlight) || undefined,
      hook: str(s.hook),
      hook_highlight: str(s.hook_highlight) || undefined,
      tips,
      cta: str(s.cta) || undefined,
      music: str(s.music) || undefined,
    }
  }
  return null
}
