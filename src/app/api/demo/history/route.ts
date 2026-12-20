import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { purgeExpiredDemoData, readVisitorToken, toClientQuote } from '@/lib/demo-history'

// Ziyaretçinin son 2 gündeki demo teklifleri
export async function GET(request: NextRequest) {
  const token = readVisitorToken(request)
  if (!token) return NextResponse.json({ quotes: [] })

  const supabase = await createClient()
  purgeExpiredDemoData(supabase)

  const { data, error } = await supabase.rpc('demo_quote_list', { p_token: token })
  if (error) {
    console.error('Demo history list error:', error.message)
    return NextResponse.json({ quotes: [] })
  }
  const quotes = (Array.isArray(data) ? data : []).map((row) => toClientQuote(supabase, row))
  return NextResponse.json({ quotes }, { headers: { 'Cache-Control': 'no-store' } })
}

// Listeden kaldır (yalnızca kendi kaydı)
export async function DELETE(request: NextRequest) {
  const token = readVisitorToken(request)
  const id = request.nextUrl.searchParams.get('id')
  if (!token || !id || !/^[0-9a-f-]{36}$/i.test(id)) {
    return NextResponse.json({ error: 'Geçersiz istek' }, { status: 400 })
  }
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('demo_quote_delete', { p_token: token, p_id: id })
  if (error) return NextResponse.json({ error: 'Silinemedi' }, { status: 500 })
  return NextResponse.json({ deleted: data === true })
}
