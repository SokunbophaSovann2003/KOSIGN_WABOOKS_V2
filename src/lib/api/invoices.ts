import { mockInvoices, saveInvoices } from "@/lib/mockData/invoices.mock"
import type { Invoice, InvoiceType, InvoiceItem } from "@/lib/mockData/invoices.mock"
import { listContactsSync } from "@/lib/api/contacts"
import { taxTypeToRate, taxTypeLabel } from "@/lib/invoice-upload-template"
import type { PaginatedResponse } from "@/types/common"

const DEFAULT_EXCHANGE_RATE = 4026

/** Round to currency scale: 2 decimals for USD, whole numbers for KHR. */
function roundCurrency(value: number, currency: "USD" | "KHR"): number {
  if (currency === "KHR") return Math.round(value)
  return Math.round(value * 100) / 100
}

/** One raw line item as carried in from an uploaded spreadsheet row. */
export interface UploadInvoiceItem {
  item: string
  specification: string
  quantity: number
  unit: string
  unitPrice: number
  discount: number
  /** Pre-filled Amount from the sheet; computed from qty×price−discount if absent. */
  amount?: number
  /** Tax Type code ("1"–"8") or label as typed in the sheet. */
  taxType: string
  remarks: string
}

/**
 * Multi-line-item invoice creation used by the Excel bulk-upload screen.
 * Each uploaded invoice group (one header + N item rows) becomes one invoice;
 * line-item amounts, tax, and totals are derived here so the importer only
 * carries raw cell values.
 */
export async function createInvoice(data: {
  invoiceNo: string
  type: InvoiceType
  issueDate: string
  dueDate: string
  contactName: string
  taxId: string
  currency: "USD" | "KHR"
  purposeAccount: string
  projectSite: string
  note: string
  items: UploadInvoiceItem[]
}): Promise<Invoice> {
  await new Promise((resolve) => setTimeout(resolve, 120))

  const items: InvoiceItem[] = data.items.map((it, i) => {
    const computed = it.quantity * it.unitPrice - (it.discount || 0)
    const amount = roundCurrency(
      it.amount != null && !isNaN(it.amount) ? it.amount : computed,
      data.currency
    )
    const taxAmount = roundCurrency(amount * taxTypeToRate(it.taxType), data.currency)
    return {
      id: String(i + 1),
      item: it.item,
      specification: it.specification,
      quantity: it.quantity,
      uom: it.unit || "pcs",
      unitPrice: it.unitPrice,
      discount: it.discount || 0,
      amount,
      taxation: taxTypeLabel(it.taxType),
      taxAmount,
      remarks: it.remarks,
      projectSite: data.projectSite || undefined,
    }
  })

  const subtotal = roundCurrency(items.reduce((s, it) => s + it.amount, 0), data.currency)
  const tax = roundCurrency(items.reduce((s, it) => s + it.taxAmount, 0), data.currency)
  const total = roundCurrency(subtotal + tax, data.currency)
  const exchangeRate = DEFAULT_EXCHANGE_RATE
  const totalKHR = data.currency === "KHR" ? total : Math.round(total * exchangeRate)

  // Best-effort match to an existing contact so the new invoice links up.
  const contact = listContactsSync().find(
    (c) =>
      c.displayName === data.contactName ||
      c.companyNameEn === data.contactName ||
      c.companyNameKh === data.contactName
  )

  const newInvoice: Invoice = {
    id: `up-${mockInvoices.length + 1}-${data.invoiceNo}`,
    type: data.type,
    invoiceNo: data.invoiceNo,
    date: data.issueDate,
    contactName: data.contactName,
    contactId: contact?.id ?? "",
    taxId: data.taxId,
    representative: "",
    currency: data.currency,
    exchangeRate,
    billingInfo: data.contactName,
    paymentTerms: "",
    issueDate: data.issueDate,
    dueDate: data.dueDate,
    purposeAccount: data.purposeAccount,
    description: data.note,
    items,
    notes: data.note,
    subtotal,
    tax,
    total,
    totalKHR,
    status: "Open",
    author: "Admin",
    lastModifiedDate: data.issueDate,
    lastModifiedBy: "Admin",
  }

  mockInvoices.unshift(newInvoice)
  saveInvoices()
  return newInvoice
}

export async function getInvoices(params?: {
  page?: number
  pageSize?: number
  search?: string
  status?: string
  type?: string
}): Promise<PaginatedResponse<Invoice>> {
  await new Promise((resolve) => setTimeout(resolve, 300))

  let filtered = [...mockInvoices]

  if (params?.search) {
    const search = params.search.toLowerCase()
    filtered = filtered.filter(
      (inv) =>
        inv.invoiceNo.toLowerCase().includes(search) ||
        inv.contactName.toLowerCase().includes(search)
    )
  }

  if (params?.status) {
    filtered = filtered.filter((inv) => inv.status === params.status)
  }

  if (params?.type) {
    filtered = filtered.filter((inv) => inv.type === params.type)
  }

  const page = params?.page || 1
  const pageSize = params?.pageSize || 15
  const start = (page - 1) * pageSize
  const end = start + pageSize

  return {
    data: filtered.slice(start, end),
    total: filtered.length,
    page,
    pageSize,
    totalPages: Math.ceil(filtered.length / pageSize),
  }
}
