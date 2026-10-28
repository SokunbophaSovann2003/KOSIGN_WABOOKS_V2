import { format } from "date-fns"
import { useInvoiceSettingsStore, DEFAULT_INVOICE_SETTINGS, type InvoiceDateFormat, type InvoiceCountingDigits } from "@/stores/invoiceSettingsStore"

function generateDocNumber(prefix: string, date: Date = new Date(), sequence: number = 1): string {
  const dateStr = format(date, 'yyyyMMdd')
  const seq = String(sequence).padStart(3, '0')
  return `${prefix}${dateStr}${seq}`
}

const DATE_FORMAT_TOKENS: Record<InvoiceDateFormat, string> = {
  YYYYMMDD: "yyyyMMdd",
  YYMMDD: "yyMMdd",
  YYYYMM: "yyyyMM",
  YYMM: "yyMM",
  YYYY: "yyyy",
  YY: "yy",
}

export function formatInvoiceDatePart(date: Date, fmt: InvoiceDateFormat): string {
  return format(date, DATE_FORMAT_TOKENS[fmt])
}

export function formatInvoiceSeqPart(seq: number, digits: InvoiceCountingDigits): string {
  return String(seq).padStart(digits, "0")
}

export function buildInvoiceNo(opts: {
  prefix: string
  date: Date
  seq: number
  dateFormat: InvoiceDateFormat
  countingDigits: InvoiceCountingDigits
}): string {
  return `${opts.prefix}${formatInvoiceDatePart(opts.date, opts.dateFormat)}${formatInvoiceSeqPart(opts.seq, opts.countingDigits)}`
}

export function generateInvoiceNo(date?: Date, seq?: number): string {
  // When the default toggle is on, fall back to the system default prefix and format.
  const s = useInvoiceSettingsStore.getState()
  const useDefault = s.useDefaultInvoiceFormat
  const prefix = useDefault
    ? DEFAULT_INVOICE_SETTINGS.invoicePrefix
    : (s.invoicePrefix?.trim() || DEFAULT_INVOICE_SETTINGS.invoicePrefix)
  const dateFormat = useDefault ? DEFAULT_INVOICE_SETTINGS.invoiceDateFormat : s.invoiceDateFormat
  const countingDigits = useDefault ? DEFAULT_INVOICE_SETTINGS.invoiceCountingDigits : s.invoiceCountingDigits
  return buildInvoiceNo({
    prefix,
    date: date ?? new Date(),
    seq: seq ?? 1,
    dateFormat,
    countingDigits,
  })
}

export function generateBillNo(date?: Date, seq?: number): string {
  return generateDocNumber('BL', date, seq)
}

export function generatePurchaseOrderNo(date?: Date, seq?: number): string {
  return generateDocNumber('PO', date, seq)
}

export function generateQuotationNo(date?: Date, seq?: number): string {
  const dateStr = format(date ?? new Date(), 'yyyyMMdd')
  const seqStr = String(seq ?? 1).padStart(3, '0')
  return `Q-${dateStr}${seqStr}`
}

export function generateReceiptNo(date?: Date, seq?: number): string {
  return generateDocNumber('R', date, seq)
}

export function generateApprovalNo(date?: Date, seq?: number): string {
  const dateStr = format(date || new Date(), 'yyyyMMdd')
  const seqStr = String(seq || 1).padStart(3, '0')
  return `VO_${dateStr}_${seqStr}`
}
