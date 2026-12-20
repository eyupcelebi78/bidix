import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { generateTemplate, QuoteData } from '@/lib/pdf-templates'
import { getBrowser, renderPdf } from '@/lib/pdf-browser'
import { randomUUID } from 'crypto'
import {
  DEMO_PDF_FOLDER,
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

export async function POST(request: NextRequest) {
  try {
    const body: DemoRequest = await request.json()
    const { companyName = 'Demo Firma', customerName = 'Demo Müşteri', stampImageBase64, selectedTemplates = ['modern', 'classic'], items } = body

    if (!items || items.length === 0) {
      return NextResponse.json({ error: 'En az bir ürün gerekli' }, { status: 400 })
    }

    // Validate items
    for (const item of items) {
      if (!item.name || item.quantity <= 0 || item.unitPrice <= 0) {
        return NextResponse.json({ error: 'Geçersiz ürün bilgileri' }, { status: 400 })
      }
    }

    // Validate templates - only allow free templates in demo
    const freeTemplates = ['modern', 'classic']
    const validTemplates = selectedTemplates.filter(t => freeTemplates.includes(t))
    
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
          product_name: item.name,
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
    const token = readVisitorToken(request) ?? newVisitorToken()
    let quote = null
    try {
      const { data, error } = await supabase.rpc('demo_quote_save', {
        p_token: token,
        p_customer: body.customerName ?? null,
        p_company: body.companyName ?? null,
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

