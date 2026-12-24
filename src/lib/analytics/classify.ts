// Sunucu tarafında ham istek bilgisinden anonim, kaba sınıflar çıkarır.

const BOT = /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview|facebookexternalhit|whatsapp\/|telegrambot|curl|wget|python|axios|node-fetch|go-http|java\/|monitor|uptime/i

export function isBot(ua: string) {
  return !ua || BOT.test(ua)
}

export function deviceOf(ua: string): 'mobile' | 'tablet' | 'desktop' {
  if (/iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobile))/i.test(ua)) return 'tablet'
  if (/Mobi|iPhone|iPod|Android|Opera Mini|IEMobile/i.test(ua)) return 'mobile'
  return 'desktop'
}

export function browserOf(ua: string) {
  if (/Instagram/i.test(ua)) return 'Instagram'
  if (/FBAN|FBAV/i.test(ua)) return 'Facebook'
  if (/Edg\//.test(ua)) return 'Edge'
  if (/OPR\/|Opera/.test(ua)) return 'Opera'
  if (/YaBrowser/.test(ua)) return 'Yandex'
  if (/SamsungBrowser/.test(ua)) return 'Samsung'
  if (/Firefox|FxiOS/.test(ua)) return 'Firefox'
  if (/CriOS|Chrome/.test(ua)) return 'Chrome'
  if (/Safari/.test(ua)) return 'Safari'
  return 'Diğer'
}

const SOURCES: [RegExp, string][] = [
  [/(^|\.)google\./, 'Google'],
  [/(^|\.)bing\.com$/, 'Bing'],
  [/(^|\.)yandex\./, 'Yandex'],
  [/duckduckgo\.com$/, 'DuckDuckGo'],
  [/(^|\.)instagram\.com$/, 'Instagram'],
  [/(^|\.)(facebook\.com|fb\.me|fb\.com)$/, 'Facebook'],
  [/(^|\.)(t\.co|x\.com|twitter\.com)$/, 'X'],
  [/(^|\.)linkedin\.com$|lnkd\.in$/, 'LinkedIn'],
  [/(^|\.)(whatsapp\.com|wa\.me)$/, 'WhatsApp'],
  [/(^|\.)youtube\.com$/, 'YouTube'],
  [/chatgpt\.com$|openai\.com$/, 'ChatGPT'],
  [/claude\.ai$|perplexity\.ai$|gemini\.google\.com$/, 'Yapay zekâ'],
]

/** Kaynak: önce utm_source, sonra uygulama içi tarayıcı, sonra yönlendiren site. */
export function sourceOf(opts: { utm?: string | null; referrer?: string | null; ua: string; ownHost: string }) {
  const utm = opts.utm?.trim().toLowerCase()
  if (utm) {
    if (utm.startsWith('ig') || utm.includes('instagram')) return 'Instagram'
    if (utm.includes('google')) return 'Google'
    if (utm.includes('whatsapp')) return 'WhatsApp'
    return utm.slice(0, 40)
  }
  if (/Instagram/i.test(opts.ua)) return 'Instagram'
  if (/FBAN|FBAV/i.test(opts.ua)) return 'Facebook'
  if (!opts.referrer) return null
  let host: string
  try {
    host = new URL(opts.referrer).hostname.replace(/^www\./, '').toLowerCase()
  } catch {
    return null
  }
  if (!host || host === opts.ownHost.replace(/^www\./, '') || host === 'localhost') return null
  for (const [re, name] of SOURCES) if (re.test(host)) return name
  return host.slice(0, 60)
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Kişiye özel parçaları (id, paylaşım kodu) gizler: /quotes/123… → /quotes/[id] */
export function normalizePath(raw: string) {
  let p = raw.split(/[?#]/)[0] || '/'
  if (!p.startsWith('/')) p = '/' + p
  if (p.length > 1) p = p.replace(/\/+$/, '')
  if (/^\/t\//.test(p)) return '/t/[paylaşım]'
  return p
    .split('/')
    .map((seg) => (UUID.test(seg) || /^\d{3,}$/.test(seg) || (seg.length >= 20 && /\d/.test(seg) && !seg.includes('-')) ? '[id]' : seg))
    .join('/')
    .slice(0, 300)
}

/** Yönetim sayfaları istatistiğe girmez. */
export function isExcludedPath(p: string) {
  return /^\/(icerik|instagram|istatistik|api)(\/|$)/.test(p)
}
