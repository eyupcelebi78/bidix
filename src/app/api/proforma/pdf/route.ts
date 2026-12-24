import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { renderPdf } from '@/lib/pdf-browser'
import { clientIp, demoServerSecret, newVisitorToken, readVisitorToken, setVisitorCookie } from '@/lib/demo-history'
import { parseProformaRequest } from '@/lib/proforma'
import { proformaHtml } from '@/lib/proforma/html'

// Proforma fatura ve fiyat teklifi PDF'i: gönderilen bilgiler yalnızca PDF üretmek için kullanılır, hiçbir yere kaydedilmez.
const MAX_BODY_BYTES = 2 * 1024 * 1024
const MAX_CONCURRENT = 3
let active = 0

const LIMIT_MESSAGES: Record<string, string> = {
  visitor: 'Bugünlük ücretsiz PDF hakların doldu. Ücretsiz hesapla sınırsız devam edebilirsin.',
  ip: 'Bu ağdan bugün çok fazla PDF üretildi. Ücretsiz hesapla sınırsız devam edebilirsin.',
  global: 'Şu an çok yoğunuz, lütfen biraz sonra tekrar dene.',
  invalid: 'İstek doğrulanamadı, sayfayı yenileyip tekrar dene.',
}

function fileName(number: string, lang: 'tr' | 'en', kind: 'proforma' | 'teklif') {
  const base = kind === 'teklif' ? (lang === 'tr' ? 'fiyat-teklifi' : 'price-quotation') : lang === 'tr' ? 'proforma-fatura' : 'proforma-invoice'
  const slug = number
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ı/g, 'i')
    .replace(/[^A-Za-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
  return `${base}${slug ? `-${slug}` : ''}.pdf`
}

export async function POST(request: NextRequest) {
  if (Number(request.headers.get('content-length') ?? 0) > MAX_BODY_BYTES) {
    return NextResponse.json({ error: 'Gönderilen bilgi çok büyük. Daha küçük bir logo dene.' }, { status: 413 })
  }
  const parsed = parseProformaRequest(await request.json().catch(() => null))
  if ('error' in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 })

  // Giriş yapmış kullanıcıya sınır yok; ziyaretçiye ana sayfadaki demo ile aynı günlük sınır uygulanır.
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  let token: string | null = null
  if (!user) {
    const secret = demoServerSecret()
    if (!secret) {
      console.error('DEMO_SERVER_SECRET tanımlı değil; proforma PDF kapalı.')
      return NextResponse.json({ error: 'PDF oluşturma şu an kullanılamıyor.' }, { status: 503 })
    }
    token = readVisitorToken(request) ?? newVisitorToken()
    const { data: rate, error } = await supabase.rpc('demo_rate_check', { p_secret: secret, p_token: token, p_ip: clientIp(request) })
    if (error) {
      console.error('Proforma rate check error:', error.message)
      return NextResponse.json({ error: 'PDF oluşturma şu an kullanılamıyor, biraz sonra tekrar dene.' }, { status: 503 })
    }
    if (!rate?.allowed) {
      const reason = String(rate?.reason ?? 'invalid')
      const res = NextResponse.json({ error: LIMIT_MESSAGES[reason] ?? LIMIT_MESSAGES.invalid, limit: reason }, { status: reason === 'global' ? 503 : 429 })
      setVisitorCookie(res, token)
      return res
    }
  }

  if (active >= MAX_CONCURRENT) {
    return NextResponse.json({ error: 'Şu an çok yoğunuz, birkaç saniye sonra tekrar dene.' }, { status: 503 })
  }
  active++
  try {
    const pdf = await renderPdf(proformaHtml(parsed.doc))
    const res = new NextResponse(new Uint8Array(pdf), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${fileName(parsed.doc.number, parsed.doc.lang, parsed.doc.kind ?? 'proforma')}"`,
        'Cache-Control': 'no-store',
      },
    })
    if (token) setVisitorCookie(res, token)
    return res
  } catch (err) {
    console.error('Proforma PDF error:', err)
    return NextResponse.json({ error: 'PDF oluşturulamadı, lütfen tekrar dene.' }, { status: 500 })
  } finally {
    active--
  }
}
