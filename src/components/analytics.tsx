import Script from 'next/script'

/**
 * Google Analytics 4 / Google Ads etiketi. Yalnızca ortam değişkeni
 * tanımlıysa yüklenir:
 *   NEXT_PUBLIC_GA_ID       → örn. G-XXXXXXXXXX (Analytics)
 *   NEXT_PUBLIC_GOOGLE_ADS_ID → örn. AW-XXXXXXXXX (Ads dönüşüm takibi)
 */
export function Analytics() {
  const ids = [process.env.NEXT_PUBLIC_GA_ID, process.env.NEXT_PUBLIC_GOOGLE_ADS_ID].filter(
    (v): v is string => !!v && /^[A-Z]{1,3}-[A-Z0-9-]+$/i.test(v),
  )
  if (ids.length === 0) return null

  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${ids[0]}`} strategy="afterInteractive" />
      <Script id="gtag-init" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());${ids
          .map((id) => `gtag('config','${id}');`)
          .join('')}`}
      </Script>
    </>
  )
}

/** Dönüşüm olayı gönderir (etiket yüklü değilse sessizce geçer). */
export function trackEvent(name: string, params?: Record<string, unknown>) {
  if (typeof window === 'undefined') return
  const w = window as unknown as { gtag?: (...args: unknown[]) => void }
  w.gtag?.('event', name, params ?? {})
}
