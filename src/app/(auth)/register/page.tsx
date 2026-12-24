'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { toast } from 'sonner'
import { Check, Loader2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { AuthField, AuthShell, authButtonClass, authErrorTr } from '@/components/auth/auth-shell'
import { track } from '@/components/site-tracker'
import { GoogleButton } from '@/components/auth/google-button'

const BENEFITS = [
  'Firma bilgilerin ve logon her teklife otomatik gelir',
  'Kaşe ve imzanı bir kez yükle, tüm tekliflerde kullan',
  '7 farklı teklif tasarımı',
  'PDF indir ya da müşterine link olarak gönder',
  'Ürün listeni ve geçmiş tekliflerini sakla',
]

function Benefits() {
  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">Hesapla neler kazanırsın?</p>
      <ul className="mt-4 space-y-3">
        {BENEFITS.map((b) => (
          <li key={b} className="flex gap-3 text-[15px]">
            <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-white">
              <Check className="size-3" strokeWidth={3} />
            </span>
            {b}
          </li>
        ))}
      </ul>
      <p className="mt-6 text-sm text-muted-foreground">
        Bidix kâr amacı gütmeyen bir araçtır; ücretli üyelik yoktur, kredi kartı istenmez.
      </p>
    </div>
  )
}

export default function RegisterPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()

    if (password.length < 6) {
      toast.error('Şifre en az 6 karakter olmalı.')
      return
    }
    if (password !== confirmPassword) {
      toast.error('Şifreler eşleşmiyor.')
      return
    }

    setLoading(true)
    const { error } = await createClient().auth.signUp({ email, password })

    if (error) {
      toast.error(authErrorTr(error.message))
      setLoading(false)
      return
    }

    track('signup')
    toast.success('Kayıt tamam! E-postana gelen doğrulama linkine tıkla.')
    router.push('/login')
  }

  return (
    <AuthShell
      title="Ücretsiz hesap oluştur"
      subtitle="Tekliflerin firmanın logosu, kaşesi ve imzasıyla hazır olsun."
      aside={<Benefits />}
    >
      <GoogleButton />
      <form onSubmit={handleRegister} className="space-y-4">
        <AuthField
          id="email"
          label="E-posta"
          type="email"
          autoComplete="email"
          placeholder="ornek@firma.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <AuthField
          id="password"
          label="Şifre"
          type="password"
          autoComplete="new-password"
          placeholder="En az 6 karakter"
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <AuthField
          id="confirmPassword"
          label="Şifre tekrar"
          type="password"
          autoComplete="new-password"
          placeholder="••••••••"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
        />
        <button type="submit" disabled={loading} className={`${authButtonClass} mt-2`}>
          {loading && <Loader2 className="size-4 animate-spin" />}
          Ücretsiz kaydol
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Zaten hesabın var mı?{' '}
        <Link href="/login" className="font-medium text-foreground underline-offset-4 hover:underline">
          Giriş yap
        </Link>
      </p>
    </AuthShell>
  )
}
