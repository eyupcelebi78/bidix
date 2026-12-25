import { createClient } from '@supabase/supabase-js'
import { browserOf, deviceOf, isBot, isExcludedPath, isMetaIp, normalizePath, sourceOf } from '@/lib/analytics/classify'

// Çerezsiz anonim istatistik toplayıcı. IP ve tarayıcı bilgisi veritabanında yalnızca
// günlük tuzla özetlenip ziyaretçi kodu yapılır; kendileri saklanmaz.
export const runtime = 'nodejs'

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
  auth: { persistSession: false, autoRefreshToken: false },
})

type Body = { k?: string; n?: string; p?: string; r?: string; q?: string }

export async function POST(req: Request) {
  const ua = req.headers.get('user-agent') ?? ''
  if (isBot(ua)) return new Response(null, { status: 204 })

  let b: Body
  try {
    const text = await req.text()
    if (text.length > 4000) return new Response(null, { status: 413 })
    b = JSON.parse(text)
  } catch {
    return new Response(null, { status: 400 })
  }

  const kind = b.k === 'e' ? 'event' : b.k === 'pv' ? 'pageview' : null
  if (!kind || typeof b.p !== 'string') return new Response(null, { status: 400 })
  const path = normalizePath(b.p)
  if (isExcludedPath(path)) return new Response(null, { status: 204 })

  const url = new URL(req.url)
  const ownHost = req.headers.get('x-forwarded-host') ?? url.host
  const params = new URLSearchParams(typeof b.q === 'string' ? b.q.slice(0, 500) : '')
  const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || req.headers.get('x-real-ip') || ''
  if (isMetaIp(ip)) return new Response(null, { status: 204 })
  const country = (req.headers.get('cf-ipcountry') ?? req.headers.get('x-vercel-ip-country') ?? '').toUpperCase()
  const loggedIn = /(^|;\s*)sb-[^=]+-auth-token(\.0)?=/.test(req.headers.get('cookie') ?? '')

  const { error } = await db.rpc('analytics_track', {
    p_kind: kind,
    p_name: kind === 'event' ? String(b.n ?? '').slice(0, 60) : null,
    p_path: path,
    p_source: kind === 'pageview' ? sourceOf({ utm: params.get('utm_source'), referrer: b.r, ua, ownHost }) : null,
    p_campaign: params.get('utm_campaign')?.slice(0, 80) ?? null,
    p_ip: ip,
    p_ua: ua,
    p_device: deviceOf(ua),
    p_browser: browserOf(ua),
    p_country: /^[A-Z]{2}$/.test(country) && country !== 'XX' ? country : null,
    p_logged_in: loggedIn,
  })
  if (error) console.error('analytics_track', error.message)
  return new Response(null, { status: 204 })
}
