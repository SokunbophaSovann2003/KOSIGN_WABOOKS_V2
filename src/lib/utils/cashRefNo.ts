import { format } from "date-fns"

export function generateCashBookRef(type: "credit" | "debit", date: Date = new Date(), seq: number = 1): string {
  const prefix = type === "credit" ? "CR" : "DB"
  const dateStr = format(date, "yyyyMMdd")
  const seqStr = String(seq).padStart(3, "0")
  return `${prefix}-${dateStr}${seqStr}`
}

export function generateOpeningBalanceRef(date: Date, currency: "USD" | "KHR"): string {
  const period = format(date, "yyyyMM")
  const suffix = currency === "KHR" ? "-KHR" : ""
  return `OB-${period}${suffix}`
}

export function generateClosingBalanceRef(date: Date, currency: "USD" | "KHR"): string {
  const period = format(date, "yyyyMM")
  const suffix = currency === "KHR" ? "-KHR" : ""
  return `CB-${period}${suffix}`
}

export function generateSettlementDocNo(date: Date = new Date(), seq: number = 1): string {
  const period = format(date, "yyyyMM")
  const seqStr = String(seq).padStart(5, "0")
  return `ADV_${period}_${seqStr}`
}

export function nextDailySequence(existingRefs: string[], date: Date, type: "credit" | "debit"): number {
  const prefix = type === "credit" ? "CR" : "DB"
  const dateStr = format(date, "yyyyMMdd")
  const pattern = new RegExp(`^${prefix}-${dateStr}(\\d{3})`)
  const used = existingRefs
    .filter((r): r is string => typeof r === "string")
    .map((r) => r.match(pattern)?.[1])
    .filter((v): v is string => Boolean(v))
    .map((v) => parseInt(v, 10))
  return used.length === 0 ? 1 : Math.max(...used) + 1
}

export function nextSettlementSequence(existingDocNos: string[], date: Date): number {
  const period = format(date, "yyyyMM")
  const pattern = new RegExp(`^ADV_${period}_(\\d{5})`)
  const used = existingDocNos
    .filter((r): r is string => typeof r === "string")
    .map((r) => r.match(pattern)?.[1])
    .filter((v): v is string => Boolean(v))
    .map((v) => parseInt(v, 10))
  return used.length === 0 ? 1 : Math.max(...used) + 1
}

export function generateRequestDocNo(date: Date = new Date(), seq: number = 1): string {
  const period = format(date, "yyyyMM")
  const seqStr = String(seq).padStart(5, "0")
  return `ARQ_${period}_${seqStr}`
}

export function nextRequestSequence(existingDocNos: string[], date: Date): number {
  const period = format(date, "yyyyMM")
  const pattern = new RegExp(`^ARQ_${period}_(\\d{5})`)
  const used = existingDocNos
    .filter((r): r is string => typeof r === "string")
    .map((r) => r.match(pattern)?.[1])
    .filter((v): v is string => Boolean(v))
    .map((v) => parseInt(v, 10))
  return used.length === 0 ? 1 : Math.max(...used) + 1
}
