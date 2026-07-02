import { parseDDMMYYYY } from "@/lib/utils"
import { mockInvoices } from "@/lib/mockData/invoices.mock"
import { mockReceipts } from "@/lib/mockData/receipts.mock"
import { mockCreditConfirmations, mockDebitConfirmations } from "@/lib/mockData/creditConfirmations.mock"

export interface BalanceOverride {
  date: string   // YYYY-MM-DD
  amount: number
}

const OVERRIDE_KEY_PREFIX = "wabooks-balance-fwd"

function overrideKey(type: "AR" | "AP", contactId: string, currency: string) {
  return `${OVERRIDE_KEY_PREFIX}-${type}-${contactId}-${currency}`
}

export function getOverride(type: "AR" | "AP", contactId: string, currency: string): BalanceOverride | null {
  if (typeof window === "undefined") return null
  try {
    const raw = window.localStorage.getItem(overrideKey(type, contactId, currency))
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (typeof parsed?.date !== "string" || typeof parsed?.amount !== "number") return null
    return parsed
  } catch {
    return null
  }
}

export function setOverride(type: "AR" | "AP", contactId: string, currency: string, override: BalanceOverride): void {
  if (typeof window === "undefined") return
  window.localStorage.setItem(overrideKey(type, contactId, currency), JSON.stringify(override))
}

export function clearOverride(type: "AR" | "AP", contactId: string, currency: string): void {
  if (typeof window === "undefined") return
  window.localStorage.removeItem(overrideKey(type, contactId, currency))
}


/** Compute the outstanding AR balance for a contact in the given currency. */
export function computeArBalance(contactId: string, currency: "USD" | "KHR"): number {
  const ov = getOverride("AR", contactId, currency)
  const cutoff = ov ? parseDDMMYYYY(ov.date) : null
  let balance = ov?.amount ?? 0

  for (const inv of mockInvoices) {
    if (inv.contactId !== contactId) continue
    if (inv.currency !== currency) continue
    if (cutoff && parseDDMMYYYY(inv.issueDate || inv.date) < cutoff) continue
    balance += inv.total - (inv.paidAmount ?? 0)
  }

  // Confirmed bank credits (A/R Received) for this contact reduce the AR balance.
  // These represent payments against forwarded balances (invoice already closed for tax).
  for (const cc of mockCreditConfirmations) {
    if (cc.status !== "Confirmed") continue
    if (cc.currency !== currency) continue
    if (cc.fromContactId !== contactId) continue
    if (cutoff && parseDDMMYYYY(cc.date) < cutoff) continue
    balance -= cc.received
  }

  return balance
}

/** Compute the outstanding AP balance for a contact in the given currency. AP source is Receipts. */
export function computeApBalance(contactId: string, currency: "USD" | "KHR"): number {
  const ov = getOverride("AP", contactId, currency)
  const cutoff = ov ? parseDDMMYYYY(ov.date) : null
  let balance = ov?.amount ?? 0

  for (const r of mockReceipts) {
    if (r.contactId !== contactId) continue
    if (r.currency !== currency) continue
    if (cutoff && parseDDMMYYYY(r.date) < cutoff) continue
    balance += r.amount
  }

  // Confirmed bank debits (A/P Paid) for this contact reduce the AP balance.
  for (const dc of mockDebitConfirmations) {
    if (dc.status !== "Confirmed") continue
    if (dc.currency !== currency) continue
    if (dc.toContactId !== contactId) continue
    if (cutoff && parseDDMMYYYY(dc.date) < cutoff) continue
    balance -= dc.received ?? dc.debit
  }

  return balance
}
