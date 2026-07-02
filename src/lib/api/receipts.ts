import { mockReceipts, saveReceipts } from "@/lib/mockData/receipts.mock"
import type { Receipt } from "@/types/receipt.types"
import { listContactsSync } from "@/lib/api/contacts"
import { whtRate } from "@/lib/receipt-upload-template"

const DEFAULT_EXCHANGE_RATE = 4026

/** Round to currency scale: 2 decimals for USD, whole numbers for KHR. */
function roundCurrency(value: number, currency: "USD" | "KHR"): number {
  if (currency === "KHR") return Math.round(value)
  return Math.round(value * 100) / 100
}

/**
 * Flat receipt creation used by the Excel bulk-upload screen. Each uploaded row
 * is one receipt; the withholding-tax amount and KHR equivalent are derived here
 * so the importer only carries raw cell values.
 */
export async function createReceipt(data: {
  receiptNo: string
  issueDate: string
  name: string
  taxId: string
  currency: "USD" | "KHR"
  amount: number
  withholdingTax: string
  purposeAccount: string
  projectSite: string
  paymentMethod: string
  note: string
}): Promise<Receipt> {
  await new Promise((resolve) => setTimeout(resolve, 120))

  const exchangeRate = DEFAULT_EXCHANGE_RATE
  const amount = roundCurrency(data.amount, data.currency)
  const taxAmount = roundCurrency(amount * whtRate(data.withholdingTax), data.currency)
  const amountKHR = data.currency === "KHR" ? amount : Math.round(amount * exchangeRate)

  // Best-effort match to an existing contact so the new receipt links up.
  const contact = listContactsSync().find(
    (c) =>
      c.displayName === data.name ||
      c.companyNameEn === data.name ||
      c.companyNameKh === data.name
  )

  const newReceipt: Receipt = {
    id: `up-${mockReceipts.length + 1}-${data.receiptNo}`,
    receiptNo: data.receiptNo,
    date: data.issueDate,
    name: data.name,
    contactId: contact?.id ?? "",
    typeOfSupplier: contact?.typeOfSupplier ?? "taxable_person",
    taxId: data.taxId,
    currency: data.currency,
    exchangeRate,
    amount,
    amountKHR,
    withholdingTax: data.withholdingTax,
    taxAmount,
    purposeAccount: data.purposeAccount,
    description: data.note,
    projectSite: data.projectSite,
    paymentMethod: data.paymentMethod,
    proof: "",
    status: "Not Yet Approved",
    requestedBy: "Admin",
    approvedBy: "",
    createdAt: data.issueDate,
  }

  mockReceipts.unshift(newReceipt)
  saveReceipts()
  return newReceipt
}
