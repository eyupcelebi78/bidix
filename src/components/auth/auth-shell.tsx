import type { ReactNode } from 'react'
import { SiteFooter, SiteHeader } from '@/components/site-chrome'

/** Giriş / kayıt sayfaları için ana sayfayla aynı görünümlü çerçeve. */
export function AuthShell({
  title,
  subtitle,
  aside,
  children,
}: {
  title: string
  subtitle: ReactNode
  aside?: ReactNode
  children: ReactNode
}) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <main className="flex-1 px-4 py-12 sm:px-6 sm:py-16">
        <div className={aside ? 'mx-auto grid max-w-4xl items-start gap-10 lg:grid-cols-[1fr_400px]' : 'mx-auto max-w-[400px]'}>
          {aside && <div className="order-2 lg:order-1 lg:pt-14">{aside}</div>}
          <div className="order-1 lg:order-2">
            <h1 className="text-center text-3xl font-semibold tracking-tight text-balance">{title}</h1>
            <p className="mt-2 text-center text-muted-foreground text-pretty">{subtitle}</p>
            <div className="mt-8 rounded-2xl border bg-card p-6 shadow-[0_1px_2px_rgb(0_0_0/0.04),0_8px_24px_-12px_rgb(0_0_0/0.12)] sm:p-7">
              {children}
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}

export function AuthField({
  id,
  label,
  ...props
}: { id: string; label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        name={id}
        className="h-11 w-full rounded-lg border bg-transparent px-3 text-[15px] outline-none transition-[border-color,box-shadow] placeholder:text-muted-foreground focus:border-foreground/40 focus:ring-3 focus:ring-foreground/10"
        {...props}
      />
    </div>
  )
}

export const authButtonClass =
  'inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-foreground px-5 text-sm font-medium text-background transition-[opacity,transform] hover:opacity-90 active:scale-[0.98] disabled:opacity-70'

/** Supabase'in İngilizce hata mesajlarını Türkçeleştirir. */
export function authErrorTr(message: string): string {
  const m = message.toLowerCase()
  if (m.includes('invalid login credentials')) return 'E-posta veya şifre hatalı.'
  if (m.includes('email not confirmed')) return 'E-posta adresin henüz doğrulanmamış. Gelen kutunu kontrol et.'
  if (m.includes('already registered') || m.includes('already been registered')) return 'Bu e-posta ile zaten bir hesap var. Giriş yapmayı dene.'
  if (m.includes('password should be at least')) return 'Şifre en az 6 karakter olmalı.'
  if (m.includes('rate limit') || m.includes('too many')) return 'Çok fazla deneme yapıldı. Biraz bekleyip tekrar dene.'
  if (m.includes('invalid') && m.includes('email')) return 'Geçerli bir e-posta adresi gir.'
  return message
}
