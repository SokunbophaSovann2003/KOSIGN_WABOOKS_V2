import type { Currency } from "./common"

export type CashBookEntryType = 'credit' | 'debit' | 'opening_balance' | 'closing_balance'

export interface CashBookEntry {
  id: string
  date?: string
  referenceNo?: string
  description: string
  contactName?: string
  contactId?: string
  purposeAccount?: string
  projectSite?: string
  entryType: CashBookEntryType
  debit: number
  credit: number
  balance: number
  currency: Currency
  author: string
  createdAt: string
  lastModifiedAt?: string
  lastModifiedBy?: string
  attachments?: string[]
  attachedExpense?: { kind: "receipt" | "bill"; id: string; documentNo: string }
  linkedAdvanceLedgerId?: string
  linkedAdvanceTxId?: string
  sourceRef?: string
  sourceLabel?: string
}
