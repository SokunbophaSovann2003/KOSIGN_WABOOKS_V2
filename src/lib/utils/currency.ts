import { DEFAULT_EXCHANGE_RATE } from "@/constants/currencies"

export function formatKHR(amount: number): string {
  const formatted = Math.abs(amount)
    .toFixed(0)
    .replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  const sign = amount < 0 ? '-' : ''
  return `${sign}R${formatted}`
}

export function formatUSD(amount: number): string {
  const formatted = Math.abs(amount)
    .toFixed(2)
    .replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  const sign = amount < 0 ? '-' : ''
  return `${sign}$${formatted}`
}

export function convertCurrency(
  amount: number,
  from: 'KHR' | 'USD',
  to: 'KHR' | 'USD',
  exchangeRate: number = DEFAULT_EXCHANGE_RATE
): number {
  if (from === to) return amount
  if (from === 'USD' && to === 'KHR') return amount * exchangeRate
  return amount / exchangeRate
}
