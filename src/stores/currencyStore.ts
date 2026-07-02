import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Currency } from '@/types/common'
import { DEFAULT_EXCHANGE_RATE, DEFAULT_CURRENCY } from '@/constants/currencies'

interface CurrencyState {
  activeCurrency: Currency
  exchangeRate: number
  setActiveCurrency: (currency: Currency) => void
  setExchangeRate: (rate: number) => void
}

export const useCurrencyStore = create<CurrencyState>()(
  persist(
    (set) => ({
      activeCurrency: DEFAULT_CURRENCY,
      exchangeRate: DEFAULT_EXCHANGE_RATE,
      setActiveCurrency: (activeCurrency) => set({ activeCurrency }),
      setExchangeRate: (exchangeRate) => set({ exchangeRate }),
    }),
    { name: 'wabooks_currency_store', version: 1 }
  )
)
