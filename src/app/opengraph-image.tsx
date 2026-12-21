import { ImageResponse } from 'next/og'

export const alt = 'Bidix — Ücretsiz online fiyat teklifi hazırlama'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

// WhatsApp, LinkedIn, Facebook ve X'te link paylaşılınca görünen kapak görseli.
export default function OpengraphImage() {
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
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <div
            style={{
              width: 72,
              height: 72,
              borderRadius: 16,
              background: '#059669',
              color: 'white',
              fontSize: 44,
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            B
          </div>
          <div style={{ fontSize: 48, fontWeight: 700 }}>Bidix</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div style={{ fontSize: 76, fontWeight: 700, lineHeight: 1.1, letterSpacing: -2 }}>
            Fiyat teklifini saniyeler içinde hazırla.
          </div>
          <div style={{ fontSize: 34, color: '#475569' }}>
            Profesyonel PDF · WhatsApp ile paylaş · Kayıt gerekmez
          </div>
        </div>
        <div style={{ fontSize: 30, color: '#059669', fontWeight: 600 }}>bidix.app</div>
      </div>
    ),
    size,
  )
}
