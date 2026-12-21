import { ImageResponse } from 'next/og'
import { getPublishedPage } from '@/lib/content-pages'

export const revalidate = 300

// Her rehber için başlığını taşıyan paylaşım görseli (WhatsApp, LinkedIn, X).
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const page = await getPublishedPage(slug).catch(() => null)
  const title = page?.title ?? 'Teklif hazırlama rehberi'
  const fontSize = title.length > 60 ? 60 : title.length > 40 ? 68 : 76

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
          <div style={{ fontSize: 40 }}>Bidix Rehber</div>
        </div>
        <div style={{ fontSize, lineHeight: 1.12, letterSpacing: -1.5, display: 'flex' }}>{title}</div>
        <div style={{ fontSize: 30, color: '#059669' }}>www.bidix.app · Ücretsiz teklif hazırla</div>
      </div>
    ),
    { width: 1200, height: 630 },
  )
}
