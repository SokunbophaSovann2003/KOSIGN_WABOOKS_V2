import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { format, parse } from "date-fns"
import { CURRENCY_CONFIG } from "@/constants/currencies"
import type { Currency } from "@/types/common"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(amount: number, currency: Currency): string {
  const config = CURRENCY_CONFIG[currency]
  const formatted = Math.abs(amount)
    .toFixed(config.decimals)
    .replace(/\B(?=(\d{3})+(?!\d))/g, config.thousandSep)
  const sign = amount < 0 ? '-' : ''
  return `${sign}${config.prefix}${formatted}`
}

export function formatDate(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return format(d, 'dd-MM-yyyy')
}

export function parseDate(dateStr: string): Date {
  return parse(dateStr, 'dd-MM-yyyy', new Date())
}

export function parseDDMMYYYY(s: string): Date {
  if (!s) return new Date(0)
  const m = s.match(/^(\d{2})-(\d{2})-(\d{4})$/)
  if (m) return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]))
  const d = new Date(s)
  return isNaN(d.getTime()) ? new Date(0) : d
}

export function parseDDMMYYYYMs(s: string): number {
  return parseDDMMYYYY(s).getTime()
}

export function formatNumber(num: number, decimals: number = 0): string {
  return num.toFixed(decimals).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}
