import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { safeNextPath, siteOrigin } from '@/lib/site'

// Google (OAuth) girişinden dönüş: kodu oturuma çevirir ve kullanıcıyı panele alır.
// Yönlendirme adresi request.url'den değil siteOrigin()'den gelir: Railway vekilinin
// arkasında request.url localhost:PORT gösterir ve kullanıcı localhost'a giderdi.
export async function GET(request: NextRequest) {
  const origin = siteOrigin(request)
  const code = request.nextUrl.searchParams.get('code')
  const next = safeNextPath(request.nextUrl.searchParams.get('next'))

  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) return NextResponse.redirect(new URL(next, origin))
  }
  return NextResponse.redirect(new URL('/login?hata=google', origin))
}
