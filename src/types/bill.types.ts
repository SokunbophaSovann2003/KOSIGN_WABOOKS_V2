export type BillStatus = "Open" | "Paid" | "Overdue" | "Pending"

export interface BillItem {
  id: string
  item: string
  specification: string
  quantity: number
  uom: string
  unitPrice: number
  amount: number
  taxation: string
  taxAmount: number
  remarks: string
}

export interface BillPayment {
  id: string
  method: "Cash" | "Cheque" | "Transfer"
  date: string
  amount: number
  reference?: string
  bank?: string
  /** For Transfer: IDs of bank transactions (withdrawals) this payment is linked to. */
  bankTxnIds?: string[]
  /** For Cheque: ID of the auto-created Cheque entry (Type=Debit). */
  chequeId?: string
}

export interface Bill {
  id: string
  billNo: string
  date: string
  name: string
  contactId: string
  taxId: string
  representative: string
  currency: "USD" | "KHR"
  exchangeRate: number
  issuerInfo: string
  paymentTerms: string
  issueDate: string
  dueDate: string
  purposeAccount: string
  projectSite: string
  description: string
  items: BillItem[]
  notes: string
  subtotal: number
  tax: number
  total: number
  totalKHR: number
  vat: number
  status: BillStatus
  user: string
  approvalRef: string
  paidAmount?: number
  payments?: BillPayment[]
  lastModifiedDate?: string
  lastModifiedBy?: string
}
