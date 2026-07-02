import { create } from "zustand"
import { persist } from "zustand/middleware"

export interface AutoMatchRule {
  contactId: string
  contactName: string
}

interface BankAutoMatchStore {
  rules: Record<string, AutoMatchRule> // key: accountNo
  setRule: (accountNo: string, rule: AutoMatchRule) => void
  removeRule: (accountNo: string) => void
  getRule: (accountNo: string) => AutoMatchRule | undefined
}

export const useBankAutoMatchStore = create<BankAutoMatchStore>()(
  persist(
    (set, get) => ({
      rules: {},
      setRule: (accountNo, rule) =>
        set((s) => ({ rules: { ...s.rules, [accountNo]: rule } })),
      removeRule: (accountNo) =>
        set((s) => {
          const r = { ...s.rules }
          delete r[accountNo]
          return { rules: r }
        }),
      getRule: (accountNo) => get().rules[accountNo],
    }),
    { name: "wabooks-bank-auto-match" }
  )
)
