import type { Currency } from '@/types/common'

export const CURRENCY_CONFIG: Record<Currency, {
  symbol: string
  prefix: string
  decimals: number
  thousandSep: string
  decimalSep: string
}> = {
  KHR: {
    symbol: '៛',
    prefix: 'R',
    decimals: 0,
    thousandSep: ',',
    decimalSep: '.',
  },
  USD: {
    symbol: '$',
    prefix: '$',
    decimals: 2,
    thousandSep: ',',
    decimalSep: '.',
  },
}

export const DEFAULT_EXCHANGE_RATE = 4026
export const DEFAULT_CURRENCY: Currency = 'USD'
