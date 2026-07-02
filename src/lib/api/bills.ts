import { mockBills, saveBills } from "@/lib/mockData/bills.mock"
import type { Bill, BillItem } from "@/types/bill.types"
import { listContactsSync } from "@/lib/api/contacts"
import { billTaxTypeToRate, billTaxTypeLabel } from "@/lib/bill-upload-template"

const DEFAULT_EXCHANGE_RATE = 4026

/** Round to currency scale: 2 decimals for USD, whole numbers for KHR. */
function roundCurrency(value: number, currency: "USD" | "KHR"): number {
  if (currency === "KHR") return Math.round(value)
  return Math.round(value * 100) / 100
}

/** One raw line item as carried in from an uploaded spreadsheet row. */
export interface UploadBillItem {
  item: string
  specification: string
  quantity: number
  unit: string
  unitPrice: number
  /** Pre-filled Amount from the sheet; computed from qty×price if absent. */
  amount?: number
  /** Tax Type code ("1"–"8") or label as typed in the sheet. */
  taxType: string
  remarks: string
}

/**
 * Multi-line-item bill creation used by the Excel bulk-upload screen.
 * Each uploaded bill group (one header + N item rows) becomes one bill;
 * line-item amounts, tax, and totals are derived here so the importer only
 * carries raw cell values.
 */
export async function createBill(data: {
  billNo: string
  issueDate: string
  dueDate: string
  name: string
  taxId: string
  currency: "USD" | "KHR"
  purposeAccount: string
  projectSite: string
  note: string
  items: UploadBillItem[]
}): Promise<Bill> {
  await new Promise((resolve) => setTimeout(resolve, 120))

  const items: BillItem[] = data.items.map((it, i) => {
    const computed = it.quantity * it.unitPrice
    const amount = roundCurrency(
      it.amount != null && !isNaN(it.amount) ? it.amount : computed,
      data.currency
    )
    const taxAmount = roundCurrency(amount * billTaxTypeToRate(it.taxType), data.currency)
    return {
      id: String(i + 1),
      item: it.item,
      specification: it.specification,
      quantity: it.quantity,
      uom: it.unit || "pcs",
      unitPrice: it.unitPrice,
      amount,
      taxation: billTaxTypeLabel(it.taxType),
      taxAmount,
      remarks: it.remarks,
    }
  })

  const subtotal = roundCurrency(items.reduce((s, it) => s + it.amount, 0), data.currency)
  const tax = roundCurrency(items.reduce((s, it) => s + it.taxAmount, 0), data.currency)
  const total = roundCurrency(subtotal + tax, data.currency)
  const exchangeRate = DEFAULT_EXCHANGE_RATE
  const totalKHR = data.currency === "KHR" ? total : Math.round(total * exchangeRate)

  // Best-effort match to an existing contact so the new bill links up.
  const contact = listContactsSync().find(
    (c) =>
      c.displayName === data.name ||
      c.companyNameEn === data.name ||
      c.companyNameKh === data.name
  )

  const newBill: Bill = {
    id: `up-${mockBills.length + 1}-${data.billNo}`,
    billNo: data.billNo,
    date: data.issueDate,
    name: data.name,
    contactId: contact?.id ?? "",
    taxId: data.taxId,
    representative: "",
    currency: data.currency,
    exchangeRate,
    issuerInfo: data.name,
    paymentTerms: "",
    issueDate: data.issueDate,
    dueDate: data.dueDate,
    purposeAccount: data.purposeAccount,
    projectSite: data.projectSite,
    description: data.note,
    items,
    notes: data.note,
    subtotal,
    tax,
    total,
    totalKHR,
    vat: tax,
    status: "Open",
    user: "Admin",
    approvalRef: "",
    lastModifiedDate: data.issueDate,
    lastModifiedBy: "Admin",
  }

  mockBills.unshift(newBill)
  saveBills()
  return newBill
}
