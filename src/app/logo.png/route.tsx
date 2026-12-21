import { ImageResponse } from 'next/og'

export const dynamic = 'force-static'

// Google'ın marka logosu için istediği en az 112×112 boyutunda kare logo.
export function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#059669',
          color: 'white',
          fontSize: 320,
          fontWeight: 700,
        }}
      >
        B
      </div>
    ),
    { width: 512, height: 512 },
  )
}
