'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'

// Çerez ve tarayıcı depolaması kullanmayan sayfa/olay sayacı.
// Site yöneticisi kendi ziyaretlerini saymamak için localStorage'da 'bidix_notrack' tutabilir.

function send(payload: Record<string, string | undefined>) {
  try {
    if (localStorage.getItem('bidix_notrack') === '1') return
  } catch {}
  const body = JSON.stringify(payload)
  try {
    if (navigator.sendBeacon?.('/api/t', new Blob([body], { type: 'text/plain' }))) return
  } catch {}
  fetch('/api/t', { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'text/plain' } }).catch(() => {})
}

/** Önemli bir işlemi kaydeder. Ad: küçük harf, rakam ve alt çizgi (ör. 'quote_generated'). */
export function track(name: string) {
  if (typeof window === 'undefined') return
  send({ k: 'e', n: name, p: location.pathname })
}

export function SiteTracker() {
  const pathname = usePathname()
  const first = useRef(true)

  useEffect(() => {
    if (!pathname) return
    // Dış yönlendiren yalnızca ilk sayfada anlamlı; sonrakiler site içi geçiş.
    send({ k: 'pv', p: pathname, r: first.current ? document.referrer : undefined, q: first.current ? location.search : undefined })
    first.current = false
  }, [pathname])

  // data-track="ad" taşıyan bağlantı/düğmelere tıklamaları say
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = (e.target as Element | null)?.closest?.('[data-track]')
      const name = el?.getAttribute('data-track')
      if (name) track(name)
    }
    document.addEventListener('click', onClick, { capture: true })
    return () => document.removeEventListener('click', onClick, { capture: true })
  }, [])

  return null
}
