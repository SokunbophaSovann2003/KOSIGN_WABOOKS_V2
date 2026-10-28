export interface ReportFilter {
  dateFrom: string
  dateTo: string
  currency?: 'KHR' | 'USD'
  contactId?: string
  category?: string
}

export interface BusinessStatusSummary {
  totalSales: number
  totalExpenses: number
  netProfit: number
  accountReceivable: number
  accountPayable: number
  currency: 'KHR' | 'USD'
}

export interface LedgerEntry {
  id: string
  date: string
  documentNo: string
  contactName: string
  description: string
  debit: number
  credit: number
  balance: number
  currency: 'KHR' | 'USD'
}
