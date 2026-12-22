'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Tables } from '@/lib/database.types'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { formatLedgerDate, formatMoney } from '@/lib/money-tr'
import { getTemplateName } from '@/lib/templates'
import { ArrowLeft, Building2, Loader2, Mail, Phone } from 'lucide-react'

type Company = Tables<'companies'>

interface CompanyQuote {
  id: string
  quote_no: string | null
  customer_name: string | null
  customer_company: string | null
  grand_total: number
  created_at: string
  dispatched_at: string | null
  paid_at: string | null
}

export default function CompanyDetailPage() {
  const params = useParams<{ id: string }>()
  const [company, setCompany] = useState<Company | null>(null)
  const [quotes, setQuotes] = useState<CompanyQuote[]>([])
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  const fetchData = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const [companyRes, quotesRes] = await Promise.all([
      supabase.from('companies').select('*').eq('id', params.id).single(),
      supabase
        .from('quotes')
        .select('id, quote_no, customer_name, customer_company, grand_total, created_at, dispatched_at, paid_at')
        .eq('company_id', params.id)
        .order('created_at', { ascending: false }),
    ])

    if (companyRes.error || !companyRes.data) {
      toast.error('Firma bulunamadı')
      setLoading(false)
      return
    }

    setCompany(companyRes.data)
    setQuotes(quotesRes.data || [])
    setLoading(false)
  }, [params.id, supabase])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (!company) {
    return (
      <div className="space-y-4">
        <p className="text-foreground">Firma bulunamadı.</p>
        <Link href="/companies">
          <Button variant="outline" className="border-border text-foreground">Firmalara dön</Button>
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <Link href="/companies" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" />
        Firmalar
      </Link>

      <div className="rounded-2xl border border-border bg-card p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-700 dark:text-emerald-400">Satış firması</p>
        <h1 className="mt-1 flex items-start gap-2 text-3xl font-bold text-foreground">
          <Building2 className="mt-1.5 h-6 w-6 shrink-0 text-emerald-700 dark:text-emerald-400" />
          <span className="break-words">{company.title}</span>
        </h1>
        <div className="mt-3 flex flex-wrap gap-2">
          <Badge className="bg-muted text-foreground">
            {company.multiplier === 1 ? 'Normal' : `+%${Math.round((company.multiplier - 1) * 100)}`}
          </Badge>
          <Badge className="bg-muted text-foreground">
            {getTemplateName(company.default_template_key || 'form')}
          </Badge>
        </div>
        <div className="mt-4 space-y-1 text-sm text-muted-foreground">
          {company.address && <p>{company.address}</p>}
          {company.phone && (
            <p className="inline-flex items-center gap-1.5">
              <Phone className="h-4 w-4" />
              {company.phone}
            </p>
          )}
          {company.email && (
            <p className="flex items-center gap-1.5">
              <Mail className="h-4 w-4" />
              {company.email}
            </p>
          )}
          {(company.tax_office || company.tax_no) && (
            <p>{[company.tax_office, company.tax_no].filter(Boolean).join(' / ')}</p>
          )}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        <div className="border-b border-border px-5 py-3">
          <h2 className="text-sm font-medium text-foreground">Bu firmadan teklifler</h2>
        </div>
        {quotes.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-muted-foreground">Bu firmadan teklif yok.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                  <th className="px-5 py-2.5 font-medium">Tarih</th>
                  <th className="px-5 py-2.5 font-medium">Belge</th>
                  <th className="px-5 py-2.5 font-medium">Müşteri</th>
                  <th className="px-5 py-2.5 font-medium">Durum</th>
                  <th className="px-5 py-2.5 text-right font-medium">Tutar</th>
                </tr>
              </thead>
              <tbody>
                {quotes.map((quote) => (
                  <tr key={quote.id} className="border-b border-border">
                    <td className="px-5 py-3 text-foreground">{formatLedgerDate(quote.created_at)}</td>
                    <td className="px-5 py-3 font-medium text-foreground">
                      {quote.quote_no || quote.id.slice(0, 8).toUpperCase()}
                    </td>
                    <td className="px-5 py-3 text-foreground">
                      {quote.customer_company || quote.customer_name || '—'}
                    </td>
                    <td className="px-5 py-3">
                      {quote.paid_at ? (
                        <Badge className="bg-emerald-500/20 text-emerald-700 dark:text-emerald-400">Ödendi</Badge>
                      ) : quote.dispatched_at ? (
                        <Badge className="bg-amber-500/20 text-amber-700 dark:text-amber-400">Sevk</Badge>
                      ) : (
                        <Badge className="bg-muted text-foreground">Teklif</Badge>
                      )}
                    </td>
                    <td className="px-5 py-3 text-right text-foreground">
                      {formatMoney(Number(quote.grand_total) || 0)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
