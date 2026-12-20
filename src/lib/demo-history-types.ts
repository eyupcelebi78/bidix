/** Ziyaretçinin geçmiş (demo) teklifi — istemci ve sunucu ortak tipi. */
export interface DemoHistoryItem {
  name: string
  quantity: number
  unitPrice: number
  vatRate: number
}

export interface DemoHistoryOffer {
  offerNo: number
  template: string
  multiplier: number
  totals: { subtotal: number; vat_total: number; grand_total: number }
  pdfUrl: string
  previewUrl: string
}

export interface DemoHistoryQuote {
  id: string
  customer_name: string | null
  company_name: string | null
  items: DemoHistoryItem[]
  offers: DemoHistoryOffer[]
  grand_total: number
  created_at: string
  expires_at: string
}
