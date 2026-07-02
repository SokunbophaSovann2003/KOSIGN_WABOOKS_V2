export type InvoiceType = "tax" | "commercial"
export type InvoiceStatus = "Open" | "Paid" | "Partially Paid" | "Overdue" | "On Hold"
export type DiscountMode = "amount" | "rate"

export interface InvoiceItem {
  id: string
  item: string
  specification: string
  quantity: number
  uom: string
  unitPrice: number
  discount: number
  amount: number
  taxation: string
  taxAmount: number
  remarks: string
  projectSite?: string
}

export interface InvoicePayment {
  id: string
  method: "Cash" | "Cheque" | "Transfer"
  date: string
  amount: number
  reference?: string
  bank?: string
  /** For Transfer: IDs of bank transactions this payment is linked to. */
  bankTxnIds?: string[]
  /** For Cheque: ID of the auto-created cheque entry, if any. */
  chequeId?: string
}

export interface Invoice {
  id: string
  type: InvoiceType
  invoiceNo: string
  date: string
  contactName: string
  contactId: string
  taxId: string
  representative: string
  currency: "USD" | "KHR"
  exchangeRate: number
  billingInfo: string
  paymentTerms: string
  issueDate: string
  dueDate: string
  purposeAccount: string
  description: string
  items: InvoiceItem[]
  notes: string
  subtotal: number
  tax: number
  total: number
  totalKHR: number
  status: InvoiceStatus
  author: string
  lastModifiedDate: string
  lastModifiedBy: string
  paidAmount?: number
  payments?: InvoicePayment[]
  discountMode?: DiscountMode
  sourceQuotationNo?: string
}
