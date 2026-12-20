import { randomBytes } from 'crypto'
import { purgeExpiredQuotePdfs } from './quote-retention'
import type { NextRequest, NextResponse } from 'next/server'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { DemoHistoryOffer, DemoHistoryQuote } from './demo-history-types'

/**
 * Ziyaretçi kimliği: tarayıcıya yazılan rastgele, httpOnly bir token.
 * JS'den okunamaz; veritabanında yalnızca SHA-256 özeti tutulur
 * (bkz. supabase/migrations/0009_demo_quotes.sql).
 */
export const VISITOR_COOKIE = 'bidix_vid'
export const DEMO_RETENTION_MS = 2 * 24 * 60 * 60 * 1000
export const DEMO_PDF_FOLDER = 'demo/offers'

const TOKEN_RE = /^[a-f0-9]{48}$/

export function readVisitorToken(request: NextRequest): string | null {
  const v = request.cookies.get(VISITOR_COOKIE)?.value
  return v && TOKEN_RE.test(v) ? v : null
}

export function newVisitorToken(): string {
  return randomBytes(24).toString('hex')
}

export function setVisitorCookie(response: NextResponse, token: string) {
  response.cookies.set(VISITOR_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  })
}

/** Veritabanında saklanan teklif versiyonu (URL yerine depolama yolu). */
export interface StoredOffer {
  offerNo: number
  template: string
  multiplier: number
  totals: DemoHistoryOffer['totals']
  path: string
}

type StoredQuote = Omit<DemoHistoryQuote, 'offers'> & { offers: StoredOffer[] }

export function toClientQuote(supabase: SupabaseClient, row: StoredQuote): DemoHistoryQuote {
  return {
    ...row,
    grand_total: Number(row.grand_total),
    offers: row.offers.map(({ path, ...o }) => {
      const url = supabase.storage.from('quotes').getPublicUrl(path).data.publicUrl
      return { ...o, pdfUrl: url, previewUrl: url }
    }),
  }
}

let lastPurge = 0

/**
 * Süresi dolan demo kayıtlarını ve 2 günden eski demo PDF'lerini siler.
 * Zamanlanmış görev olmadığı için trafikle tetiklenir; süreç başına en fazla
 * 10 dakikada bir çalışır ve isteği bekletmez. Liste sorgusu süresi
 * dolanları zaten filtrelediği için gecikme kullanıcıya yansımaz.
 */
export function purgeExpiredDemoData(supabase: SupabaseClient) {
  const now = Date.now()
  if (now - lastPurge < 10 * 60 * 1000) return
  lastPurge = now
  purgeExpiredQuotePdfs(supabase) // kayıtlı kullanıcı PDF'leri (kendi 30 dk sınırı var)

  void (async () => {
    try {
      await supabase.rpc('demo_quote_purge')
      const { data: files } = await supabase.storage.from('quotes').list(DEMO_PDF_FOLDER, {
        limit: 100,
        sortBy: { column: 'created_at', order: 'asc' },
      })
      const expired = (files ?? [])
        .filter((f) => f.created_at && now - new Date(f.created_at).getTime() > DEMO_RETENTION_MS + 60_000)
        .map((f) => `${DEMO_PDF_FOLDER}/${f.name}`)
      if (expired.length > 0) await supabase.storage.from('quotes').remove(expired)
    } catch (err) {
      console.warn('Demo cleanup failed (non-critical):', err)
    }
  })()
}

/** Railway gerçek istemci IP'sini X-Real-IP ile iletir; yerelde yoktur. */
export function clientIp(request: NextRequest): string {
  const real = request.headers.get('x-real-ip')?.trim()
  if (real) return real
  const fwd = request.headers.get('x-forwarded-for')
  // Zincirin sonundaki, bize en yakın vekilin eklediği adres (istemci başını sahteleyebilir)
  return fwd?.split(',').pop()?.trim() || 'unknown'
}

/** Sınır ve kayıt fonksiyonlarını yalnızca sunucunun çağırabilmesi için anahtar */
export function demoServerSecret(): string | null {
  const s = process.env.DEMO_SERVER_SECRET
  return s && s.length >= 32 ? s : null
}

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}
