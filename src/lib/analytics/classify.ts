// Sunucu tarafında ham istek bilgisinden anonim, kaba sınıflar çıkarır.

const BOT = /bot|crawl|googleother|google-inspectiontool|google-read-aloud|google-safety|feedfetcher|mediapartners|apis-google|spider|slurp|headless|lighthouse|pagespeed|preview|facebookexternalhit|whatsapp\/|telegrambot|curl|wget|python|axios|node-fetch|go-http|java\/|monitor|uptime/i

export function isBot(ua: string) {
  return !ua || BOT.test(ua)
}

// Meta'nın (Facebook, Instagram, WhatsApp) IPv4 blokları (AS32934). Gönderideki bağlantıyı kontrol eden
// sunucuları normal Chrome gibi görünür; bu adreslerden gelen sayfa görüntülemeleri ziyaretçi değildir.
const META_V4 = [
  '31.13.24.0/21', '31.13.64.0/18', '45.64.40.0/22', '57.141.0.0/16', '57.144.0.0/14', '66.220.144.0/20', '69.63.176.0/20',
  '69.171.224.0/19', '74.119.76.0/22', '102.132.96.0/20', '103.4.96.0/22', '129.134.0.0/16', '147.75.208.0/20',
  '157.240.0.0/16', '163.70.128.0/17', '163.77.128.0/17', '173.252.64.0/18', '179.60.192.0/22', '185.60.216.0/22',
  '185.89.216.0/22', '199.201.64.0/22', '204.15.20.0/22',
].map((c) => {
  const [ip, bits] = c.split('/')
  return [ipv4ToInt(ip)!, Number(bits)] as const
})

function ipv4ToInt(ip: string): number | null {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(ip.replace(/^::ffff:/i, ''))
  if (!m) return null
  const parts = m.slice(1).map(Number)
  if (parts.some((n) => n > 255)) return null
  return ((parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]) >>> 0
}

/** Meta (Facebook/Instagram) sunucusu mu? IPv6'da 2a03:2880::/32. */
export function isMetaIp(ip: string) {
  const v = ip.trim().toLowerCase()
  if (v.startsWith('2a03:2880:')) return true
  const n = ipv4ToInt(v)
  if (n == null) return false
  return META_V4.some(([base, bits]) => bits === 0 || (n >>> (32 - bits)) === (base >>> (32 - bits)))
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
