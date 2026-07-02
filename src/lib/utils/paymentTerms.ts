import { PAYMENT_TERMS } from "@/constants/paymentTerms"

export const CUSTOM_PAYMENT_TERM = "custom"

const CANONICAL_DAYS: Record<string, number> = {
  due_on_receipt: 0,
  net_7: 7,
  net_15: 15,
  net_30: 30,
  net_45: 45,
  net_60: 60,
  net_90: 90,
}

export function normalizePaymentTerm(term: string | null | undefined): string {
  if (!term) return ""
  const t = term.trim().toLowerCase().replace(/[\s-]+/g, "_")
  if (t in CANONICAL_DAYS) return t
  if (t === CUSTOM_PAYMENT_TERM) return CUSTOM_PAYMENT_TERM
  const compact = t.replace(/_/g, "")
  if (compact === "dueonreceipt") return "due_on_receipt"
  const m = compact.match(/^net(\d+)$/)
  if (m) {
    const canonical = `net_${m[1]}`
    if (canonical in CANONICAL_DAYS) return canonical
  }
  return CUSTOM_PAYMENT_TERM
}

export function getPaymentTermDays(term: string | null | undefined): number | null {
  if (!term) return null
  const normalized = normalizePaymentTerm(term)
  if (normalized === CUSTOM_PAYMENT_TERM) return null
  return normalized in CANONICAL_DAYS ? CANONICAL_DAYS[normalized] : null
}

function parseISODate(dateStr: string): Date | null {
  if (!dateStr) return null
  const m = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!m) return null
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])))
  return Number.isNaN(d.getTime()) ? null : d
}

function formatISODate(d: Date): string {
  const y = d.getUTCFullYear()
  const m = String(d.getUTCMonth() + 1).padStart(2, "0")
  const day = String(d.getUTCDate()).padStart(2, "0")
  return `${y}-${m}-${day}`
}

export function addDaysToDate(dateStr: string, days: number): string {
  const d = parseISODate(dateStr)
  if (!d) return ""
  d.setUTCDate(d.getUTCDate() + days)
  return formatISODate(d)
}

export function calculateDueDate(issueDate: string, term: string): string {
  const days = getPaymentTermDays(term)
  if (days === null || !issueDate) return ""
  return addDaysToDate(issueDate, days)
}

export function daysBetween(issueDate: string, dueDate: string): number | null {
  const a = parseISODate(issueDate)
  const b = parseISODate(dueDate)
  if (!a || !b) return null
  return Math.round((b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24))
}

export function inferPaymentTerm(issueDate: string, dueDate: string): string {
  const diff = daysBetween(issueDate, dueDate)
  if (diff === null || diff < 0) return CUSTOM_PAYMENT_TERM
  for (const opt of PAYMENT_TERMS) {
    if (CANONICAL_DAYS[opt.value] === diff) return opt.value
  }
  return CUSTOM_PAYMENT_TERM
}

export const PAYMENT_TERM_OPTIONS = [
  ...PAYMENT_TERMS,
  { value: CUSTOM_PAYMENT_TERM, label: "Custom" },
] as const
