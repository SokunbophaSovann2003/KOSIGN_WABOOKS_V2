import { useCallback } from 'react'
import { formatCurrency } from '@/lib/utils'
import { formatKHR, formatUSD, convertCurrency } from '@/lib/utils/currency'
import { useCurrencyStore } from '@/stores/currencyStore'
import type { Currency } from '@/types/common'

export function useCurrency() {
  const { activeCurrency, exchangeRate } = useCurrencyStore()

  const format = useCallback((amount: number, currency?: Currency) => {
    return formatCurrency(amount, currency || activeCurrency)
  }, [activeCurrency])

  const convert = useCallback((amount: number, from: Currency, to?: Currency) => {
    return convertCurrency(amount, from, to || activeCurrency, exchangeRate)
  }, [activeCurrency, exchangeRate])

  return {
    activeCurrency,
    exchangeRate,
    format,
    formatKHR,
    formatUSD,
    convert,
  }
}
