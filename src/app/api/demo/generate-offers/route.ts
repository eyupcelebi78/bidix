import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { generateTemplate, QuoteData } from '@/lib/pdf-templates'
import { isTemplateKey } from '@/lib/templates'
import { getBrowser, renderPdf } from '@/lib/pdf-browser'
import { randomUUID } from 'crypto'
import {
  clientIp,
  DEMO_PDF_FOLDER,
  demoServerSecret,
  escapeHtml,
  newVisitorToken,
  purgeExpiredDemoData,
  readVisitorToken,
  setVisitorCookie,
  toClientQuote,
  type StoredOffer,
} from '@/lib/demo-history'

interface DemoItem {
  name: string
  quantity: number
  unitPrice: number
  vatRate: number
}

interface DemoRequest {
  companyName?: string
  customerName?: string
  stampImageBase64?: string | null
  selectedTemplates?: string[]
  items: DemoItem[]
}

// ── Sınırlar ──────────────────────────────────────────────────────────────
const MAX_BODY_BYTES = 4 * 1024 * 1024
const MAX_ITEMS = 50
const MAX_TEXT = 200
const MAX_STAMP_CHARS = 2_900_000 // ~2 MB görselin base64 hali
const STAMP_RE = /^data:image\/(png|jpe?g|gif|webp);base64,[A-Za-z0-9+/=]+$/
// Aynı anda en fazla bu kadar demo üretimi (her biri Chromium'da PDF basar)
const MAX_CONCURRENT = 3
let active = 0

const LIMIT_MESSAGES: Record<string, string> = {
  visitor: 'Bugünlük ücretsiz deneme hakların doldu. Ücretsiz hesapla sınırsız teklif hazırlayabilirsin.',
  ip: 'Bu ağdan bugün çok fazla deneme yapıldı. Ücretsiz hesapla sınırsız devam edebilirsin.',
  global: 'Şu an çok yoğunuz, lütfen biraz sonra tekrar dene.',
  invalid: 'İstek doğrulanamadı, sayfayı yenileyip tekrar dene.',
}

const isText = (v: unknown, max = MAX_TEXT) => typeof v === 'string' && v.length <= max
const isNum = (v: unknown, min: number, max: number) =>
  typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max

function validate(body: unknown): string | null {
  if (!body || typeof body !== 'object') return 'Geçersiz istek'
  const b = body as Record<string, unknown>
  if (!Array.isArray(b.items) || b.items.length === 0) return 'En az bir ürün gerekli'
  if (b.items.length > MAX_ITEMS) return `En fazla ${MAX_ITEMS} kalem eklenebilir`
  for (const it of b.items as Record<string, unknown>[]) {
    if (!it || typeof it !== 'object') return 'Geçersiz ürün bilgileri'
    if (!isText(it.name) || !(it.name as string).trim()) return 'Ürün adı 1–200 karakter olmalı'
    if (!isNum(it.quantity, 0.0001, 1_000_000)) return 'Geçersiz adet'
    if (!isNum(it.unitPrice, 0.01, 1_000_000_000)) return 'Geçersiz birim fiyat'
    if (!isNum(it.vatRate, 0, 100)) return 'Geçersiz KDV oranı'
  }
  if (b.customerName != null && !isText(b.customerName)) return 'Müşteri adı en fazla 200 karakter olabilir'
  if (b.companyName != null && !isText(b.companyName)) return 'Firma adı en fazla 200 karakter olabilir'
  if (b.stampImageBase64 != null) {
    if (typeof b.stampImageBase64 !== 'string' || b.stampImageBase64.length > MAX_STAMP_CHARS || !STAMP_RE.test(b.stampImageBase64)) {
      return 'Kaşe görseli geçersiz ya da 2 MB’tan büyük'
    }
  }
  if (b.selectedTemplates != null && (!Array.isArray(b.selectedTemplates) || b.selectedTemplates.length > 3)) {
    return 'Geçersiz şablon seçimi'
  }
  return null
}

export async function POST(request: NextRequest) {
  const length = Number(request.headers.get('content-length') || 0)
  if (length > MAX_BODY_BYTES) {
    return NextResponse.json({ error: 'İstek çok büyük' }, { status: 413 })
  }
  if (active >= MAX_CONCURRENT) {
    return NextResponse.json({ error: 'Şu an çok yoğunuz, birkaç saniye sonra tekrar dene.' }, { status: 503 })
  }
  active++
  try {
    return await handle(request)
  } finally {
    active--
  }
}

async function handle(request: NextRequest) {
  try {
    const body: DemoRequest = await request.json().catch(() => null)
    const invalid = validate(body)
    if (invalid) return NextResponse.json({ error: invalid }, { status: 400 })

    // Şablonlara gidecek metinler kaçışlanır (HTML olarak yorumlanmasın)
    const customerName = escapeHtml(body.customerName?.trim() || 'Demo Müşteri')
    const companyName = escapeHtml(body.companyName?.trim() || 'Demo Firma')
    const stampImageBase64 = body.stampImageBase64 ?? null
    const selectedTemplates = body.selectedTemplates ?? ['modern', 'classic']
    const items = body.items.map((i) => ({ ...i, name: i.name.trim() }))

    // Demo, sitedeki tüm hazır şablonları kullanabilir (Bidix ücretsizdir); en fazla iki teklif üretilir
    const validTemplates = [...new Set(selectedTemplates.filter(isTemplateKey))].slice(0, 2)
    
    if (validTemplates.length === 0) {
      return NextResponse.json({ error: 'Geçerli şablon seçilmedi' }, { status: 400 })
    }

    // Define multipliers for each template
    const multipliers = [1.0, 1.1, 1.15]
    
    // Create offers config from selected templates
    const offersConfig = validTemplates.map((template, index) => ({
      template,
      multiplier: multipliers[index] || 1.0,
      offerNo: index + 1,
    }))

    const supabase = await createClient()

    // Sunucu tarafı kullanım sınırı (tarayıcı, IP ve site geneli)
    const secret = demoServerSecret()
    if (!secret) {
      console.error('DEMO_SERVER_SECRET tanımlı değil; demo üretimi kapalı.')
      return NextResponse.json({ error: 'Demo şu an kullanılamıyor.' }, { status: 503 })
    }
    const token = readVisitorToken(request) ?? newVisitorToken()
    const { data: rate, error: rateError } = await supabase.rpc('demo_rate_check', {
      p_secret: secret,
      p_token: token,
      p_ip: clientIp(request),
    })
    if (rateError) {
      console.error('Demo rate check error:', rateError.message)
      return NextResponse.json({ error: 'Demo şu an kullanılamıyor, biraz sonra tekrar dene.' }, { status: 503 })
    }
    if (!rate?.allowed) {
      const reason = String(rate?.reason ?? 'invalid')
      const res = NextResponse.json(
        { error: LIMIT_MESSAGES[reason] ?? LIMIT_MESSAGES.invalid, limit: reason },
        { status: reason === 'global' ? 503 : 429 },
      )
      setVisitorCookie(res, token)
      return res
    }

    // Tarayıcının açılabildiğini baştan kontrol et
    try {
      await getBrowser()
    } catch (launchError) {
      console.error('Browser launch error:', launchError)
      throw new Error('PDF oluşturucu başlatılamadı. Lütfen daha sonra tekrar deneyin.')
    }

    const generatedOffers = []
    const storedOffers: StoredOffer[] = []

    for (const config of offersConfig) {
      // Calculate totals with multiplier
      const calculatedItems = items.map((item) => {
        const unitPriceEffective = item.unitPrice * config.multiplier
        const lineSubtotal = unitPriceEffective * item.quantity
        const lineVat = lineSubtotal * (item.vatRate / 100)
        const lineTotal = lineSubtotal + lineVat

        return {
          product_name: escapeHtml(item.name),
          product_brand: null,
          product_unit: 'Adet',
          quantity: item.quantity,
          unit_price_effective: unitPriceEffective,
          vat_rate: item.vatRate,
          line_subtotal: lineSubtotal,
          line_vat: lineVat,
          line_total: lineTotal,
        }
      })

      const subtotal = calculatedItems.reduce((sum, item) => sum + item.line_subtotal, 0)
      const vatTotal = calculatedItems.reduce((sum, item) => sum + item.line_vat, 0)
      const grandTotal = subtotal + vatTotal

      // Prepare quote data
      const quoteData: QuoteData = {
        quote: {
          id: `demo-${Date.now()}-${config.offerNo}`,
          quote_no: `DEMO-${config.offerNo}-${Date.now().toString().slice(-6)}`,
          customer_name: customerName,
          customer_company: null,
          currency: 'TRY',
          subtotal,
          vat_total: vatTotal,
          grand_total: grandTotal,
          created_at: new Date().toISOString(),
        },
        company: {
          title: companyName,
          address: null,
          tax_office: null,
          tax_no: null,
          phone: null,
          email: null,
          iban: null,
          logo_url: null,
        },
        signature: stampImageBase64
          ? {
              signer_name: 'Demo Kullanıcı',
              signer_title: 'Yetkili',
              signature_image_url: null,
              stamp_image_url: stampImageBase64, // Use base64 directly in demo
            }
          : null,
        items: calculatedItems,
      }

      // Generate HTML
      const html = generateTemplate(config.template, quoteData)

      // Generate PDF
      let pdfBuffer: Buffer
      try {
        pdfBuffer = await renderPdf(html, 'networkidle')
      } catch (pdfError) {
        console.error('PDF generation error:', pdfError)
        continue // Skip this offer and try next one
      }

      // Upload PDF to Supabase Storage (tahmin edilemez ad: başkası URL'yi bulamasın)
      const fileName = `${DEMO_PDF_FOLDER}/${randomUUID()}-${config.offerNo}-${config.template}.pdf`

      const { error: uploadError } = await supabase.storage
        .from('quotes')
        .upload(fileName, pdfBuffer, {
          contentType: 'application/pdf',
          upsert: false,
        })

      if (uploadError) {
        console.error('PDF upload error:', uploadError)
        continue // Skip this offer if upload fails
      }

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('quotes')
        .getPublicUrl(fileName)

      generatedOffers.push({
        offerNo: config.offerNo,
        template: config.template,
        multiplier: config.multiplier,
        totals: {
          subtotal,
          vat_total: vatTotal,
          grand_total: grandTotal,
        },
        pdfUrl: publicUrl,
        previewUrl: publicUrl, // Same URL for preview
      })
      storedOffers.push({
        offerNo: config.offerNo,
        template: config.template,
        multiplier: config.multiplier,
        totals: { subtotal, vat_total: vatTotal, grand_total: grandTotal },
        path: fileName,
      })
    }

    // Track demo offer generation count in database
    try {
      const { error: insertError } = await supabase
        .from('demo_stats')
        .insert({
          created_at: new Date().toISOString(),
        })

      if (insertError) {
        console.warn('Demo stats tracking error (non-critical):', insertError.message)
      }
    } catch (statsError) {
      console.warn('Demo stats tracking failed (non-critical):', statsError)
    }

    if (generatedOffers.length === 0) {
      return NextResponse.json({ error: 'Teklifler oluşturulamadı' }, { status: 500 })
    }

    // Ziyaretçinin geçmişine kaydet (sol kenar çubuğu, 2 gün). Başarısız olursa
    // teklif yine döner; yalnızca geçmişte görünmez.
    let quote = null
    try {
      const { data, error } = await supabase.rpc('demo_quote_save', {
        p_secret: secret,
        p_token: token,
        p_customer: body.customerName?.trim() || null,
        p_company: body.companyName?.trim() || null,
        p_items: items.map((i) => ({
          name: i.name,
          quantity: i.quantity,
          unitPrice: i.unitPrice,
          vatRate: i.vatRate,
        })),
        p_offers: storedOffers,
        p_grand_total: storedOffers[0]?.totals.grand_total ?? 0,
      })
      if (error) console.warn('Demo history save error (non-critical):', error.message)
      else if (data) quote = toClientQuote(supabase, data)
    } catch (saveError) {
      console.warn('Demo history save failed (non-critical):', saveError)
    }
    purgeExpiredDemoData(supabase)

    const response = NextResponse.json({ offers: generatedOffers, quote })
    setVisitorCookie(response, token)
    return response
  } catch (error) {
    console.error('Generate offers error:', error)
    const errorMessage = error instanceof Error ? error.message : 'Teklifler oluşturulurken hata oluştu'
    const errorStack = error instanceof Error ? error.stack : ''
    console.error('Error stack:', errorStack)
    
    return NextResponse.json(
      { 
        error: errorMessage,
        details: process.env.NODE_ENV === 'development' ? errorStack : undefined
      },
      { status: 500 }
    )
  }
}

