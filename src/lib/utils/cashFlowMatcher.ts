import { mockInvoices, saveInvoices, type Invoice, type InvoicePayment } from "@/lib/mockData/invoices.mock"
import { mockBills, saveBills, type Bill, type BillPayment } from "@/lib/mockData/bills.mock"

export type SettlementHit = {
  kind: "invoice" | "bill"
  documentNo: string
  paymentId: string
}

/**
 * Find an open invoice that exactly matches the bank reference.
 * The reference is matched against invoiceNo prefix (bank refs often truncate).
 */
function findInvoiceByReference(reference: string, currency: "USD" | "KHR", contactNameHint?: string): Invoice | undefined {
  if (!reference) return undefined
  const cleaned = reference.replace(/[.\s]+$/g, "").trim()
  if (!cleaned) return undefined

  const candidates = mockInvoices.filter((inv) => {
    if (inv.currency !== currency) return false
    if (inv.status === "Paid") return false
    return cleaned.startsWith(inv.invoiceNo) || inv.invoiceNo.startsWith(cleaned)
  })

  if (candidates.length === 1) return candidates[0]
  if (candidates.length > 1 && contactNameHint) {
    const hint = contactNameHint.toLowerCase()
    const narrower = candidates.filter((inv) => inv.contactName.toLowerCase().includes(hint))
    if (narrower.length === 1) return narrower[0]
  }
  return undefined
}

export function settleInvoiceFromBankCredit(args: {
  reference: string
  amount: number
  currency: "USD" | "KHR"
  date: string
  fromContact?: string
  externalRef: string
}): { invoiceNo: string; paymentId: string } | null {
  const inv = findInvoiceByReference(args.reference, args.currency, args.fromContact)
  if (!inv) return null

  const payment: InvoicePayment = {
    id: `pay-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    method: "Transfer",
    date: args.date,
    amount: args.amount,
    reference: args.externalRef,
  }

  const newPaid = (inv.paidAmount ?? 0) + args.amount
  inv.payments = [...(inv.payments ?? []), payment]
  inv.paidAmount = newPaid
  inv.status = newPaid + 0.001 >= inv.total
    ? "Paid"
    : inv.status === "Overdue"
      ? "Overdue"
      : "Partially Paid"
  inv.lastModifiedDate = new Date().toLocaleDateString("en-GB").replace(/\//g, "-")
  saveInvoices()

  return { invoiceNo: inv.invoiceNo, paymentId: payment.id }
}

/**
 * Single open invoice for this contact + currency + amount? Auto-settle.
 * Used by cheque-cleared (Credit) flow.
 */
export function settleInvoiceFromExactMatch(args: {
  contactName: string
  amount: number
  currency: "USD" | "KHR"
  date: string
  externalRef: string
}): { invoiceNo: string; paymentId: string } | null {
  const candidates = mockInvoices.filter((inv) => {
    if (inv.currency !== args.currency) return false
    if (inv.status === "Paid") return false
    if (inv.contactName.toLowerCase() !== args.contactName.toLowerCase()) return false
    const outstanding = inv.total - (inv.paidAmount ?? 0)
    return Math.abs(outstanding - args.amount) < 0.01
  })
  if (candidates.length !== 1) return null

  const inv = candidates[0]
  const payment: InvoicePayment = {
    id: `pay-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    method: "Cheque",
    date: args.date,
    amount: args.amount,
    reference: args.externalRef,
  }
  inv.payments = [...(inv.payments ?? []), payment]
  inv.paidAmount = (inv.paidAmount ?? 0) + args.amount
  inv.status = "Paid"
  inv.lastModifiedDate = new Date().toLocaleDateString("en-GB").replace(/\//g, "-")
  saveInvoices()
  return { invoiceNo: inv.invoiceNo, paymentId: payment.id }
}

export function unsettleByPaymentReference(externalRef: string): { undid: number } {
  let undid = 0

  for (const inv of mockInvoices) {
    const matches = (inv.payments ?? []).filter((p) => p.reference === externalRef)
    if (matches.length === 0) continue
    const refunded = matches.reduce((sum, p) => sum + p.amount, 0)
    inv.payments = (inv.payments ?? []).filter((p) => p.reference !== externalRef)
    inv.paidAmount = Math.max(0, (inv.paidAmount ?? 0) - refunded)
    inv.status = inv.paidAmount <= 0
      ? (inv.status === "Overdue" ? "Overdue" : "Open")
      : inv.paidAmount + 0.001 >= inv.total
        ? "Paid"
        : "Partially Paid"
    undid += matches.length
  }
  if (undid > 0) saveInvoices()

  let billUndid = 0
  for (const bill of mockBills) {
    const matches = (bill.payments ?? []).filter((p) => p.reference === externalRef)
    if (matches.length === 0) continue
    const refunded = matches.reduce((sum, p) => sum + p.amount, 0)
    bill.payments = (bill.payments ?? []).filter((p) => p.reference !== externalRef)
    bill.paidAmount = Math.max(0, (bill.paidAmount ?? 0) - refunded)
    bill.status = bill.paidAmount <= 0
      ? (bill.status === "Overdue" ? "Overdue" : "Open")
      : bill.paidAmount + 0.001 >= bill.total
        ? "Paid"
        : "Open"
    billUndid += matches.length
  }
  if (billUndid > 0) saveBills()

  return { undid: undid + billUndid }
}

function findBillByReference(reference: string, currency: "USD" | "KHR", contactNameHint?: string): Bill | undefined {
  if (!reference) return undefined
  const cleaned = reference.replace(/[.\s]+$/g, "").trim()
  if (!cleaned) return undefined

  const candidates = mockBills.filter((b) => {
    if (b.currency !== currency) return false
    if (b.status === "Paid") return false
    return cleaned.startsWith(b.billNo) || b.billNo.startsWith(cleaned)
  })

  if (candidates.length === 1) return candidates[0]
  if (candidates.length > 1 && contactNameHint) {
    const hint = contactNameHint.toLowerCase()
    const narrower = candidates.filter((b) => b.name.toLowerCase().includes(hint))
    if (narrower.length === 1) return narrower[0]
  }
  return undefined
}

export function settleBillFromBankDebit(args: {
  reference: string
  amount: number
  currency: "USD" | "KHR"
  date: string
  toContact?: string
  externalRef: string
}): { billNo: string; paymentId: string } | null {
  const bill = findBillByReference(args.reference, args.currency, args.toContact)
  if (!bill) return null

  const payment: BillPayment = {
    id: `pay-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    method: "Transfer",
    date: args.date,
    amount: args.amount,
    reference: args.externalRef,
  }

  const newPaid = (bill.paidAmount ?? 0) + args.amount
  bill.payments = [...(bill.payments ?? []), payment]
  bill.paidAmount = newPaid
  bill.status = newPaid + 0.001 >= bill.total ? "Paid" : "Open"
  saveBills()

  return { billNo: bill.billNo, paymentId: payment.id }
}

export function settleBillFromExactMatch(args: {
  contactName: string
  amount: number
  currency: "USD" | "KHR"
  date: string
  externalRef: string
}): { billNo: string; paymentId: string } | null {
  const candidates = mockBills.filter((b) => {
    if (b.currency !== args.currency) return false
    if (b.status === "Paid") return false
    if (b.name.toLowerCase() !== args.contactName.toLowerCase()) return false
    const outstanding = b.total - (b.paidAmount ?? 0)
    return Math.abs(outstanding - args.amount) < 0.01
  })
  if (candidates.length !== 1) return null

  const bill = candidates[0]
  const payment: BillPayment = {
    id: `pay-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    method: "Cheque",
    date: args.date,
    amount: args.amount,
    reference: args.externalRef,
  }
  bill.payments = [...(bill.payments ?? []), payment]
  bill.paidAmount = (bill.paidAmount ?? 0) + args.amount
  bill.status = "Paid"
  saveBills()
  return { billNo: bill.billNo, paymentId: payment.id }
}
