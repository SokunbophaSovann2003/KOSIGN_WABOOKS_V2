export type ReceiptStatus = "Approved" | "Not Yet Approved"

export interface Receipt {
  id: string
  receiptNo: string
  date: string
  name: string
  contactId: string
  typeOfSupplier: "taxable_person" | "non_taxable" | "overseas_company"
  taxId: string
  currency: "USD" | "KHR"
  exchangeRate: number
  amount: number
  amountKHR: number
  withholdingTax: string
  taxAmount: number
  purposeAccount: string
  description: string
  projectSite: string
  paymentMethod: string
  proof: string
  status: ReceiptStatus
  requestedBy: string
  approvedBy: string
  createdAt: string
  /** Document No. of the Approval this receipt has been submitted under (e.g. "VO_260511_001").
   * Empty/undefined means the receipt has not yet been requested for approval (row shows yellow). */
  approvalRef?: string
}
