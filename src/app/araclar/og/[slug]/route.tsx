import { ImageResponse } from 'next/og'
import { TOOLS } from '@/lib/tools'

export const dynamic = 'force-static'
export const dynamicParams = false
export function generateStaticParams() {
  return TOOLS.map((t) => ({ slug: t.slug }))
}

// Her araç için adını taşıyan paylaşım görseli (WhatsApp, LinkedIn, X).
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const tool = TOOLS.find((t) => t.slug === slug)
  const name = tool?.name ?? 'Ücretsiz araçlar'
  const sub =
    tool?.slug === 'proforma-fatura-ornegi-excel'
      ? 'Formüllü .xlsx · Türkçe ve İngilizce · Ücretsiz'
      : tool?.group === 'sablon'
        ? 'Word · Excel · PDF · Türkçe ve İngilizce'
        : tool?.group === 'pdf'
          ? 'Ücretsiz · Üyeliksiz · Dosyan cihazından çıkmaz'
          : 'Ücretsiz · Üyeliksiz · Formülüyle birlikte'

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: 80,
          background: 'linear-gradient(135deg, #ecfdf5 0%, #ffffff 55%, #ecfeff 100%)',
          color: '#0f172a',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: 14,
              background: '#059669',
              color: 'white',
              fontSize: 40,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            B
          </div>
          <div style={{ fontSize: 40 }}>Bidix Araçlar</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div style={{ fontSize: 96, lineHeight: 1.05, letterSpacing: -2.5, display: 'flex' }}>{name}</div>
          <div style={{ fontSize: 34, color: '#334155', display: 'flex' }}>{sub}</div>
        </div>
        <div style={{ fontSize: 30, color: '#059669' }}>{`www.bidix.app${tool?.path ?? '/araclar'}`}</div>
      </div>
    ),
    { width: 1200, height: 630 },
  )
}
