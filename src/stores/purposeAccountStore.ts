import { useMemo } from "react"
import { create } from "zustand"
import { persist } from "zustand/middleware"

export type PurposeDirection = "credit" | "debit"

export interface PurposeItem {
  id: string
  name: string
  description: string
  active: boolean
  direction: PurposeDirection
}

const DEFAULT_CREDIT: Omit<PurposeItem, "direction">[] = [
  { id: "c1", name: "Suspense Payment Collected", description: "Recovered payments with unclear transaction details", active: true },
  { id: "c2", name: "Other Income", description: "Other miscellaneous incomes", active: true },
  { id: "c3", name: "Transfer between My Accounts", description: "Deposit from my other account", active: true },
  { id: "c4", name: "A/R Received", description: "Received payments that require to match with Contacts or Proofs", active: true },
  { id: "c5", name: "Repaid from Cash Advances", description: "Recover the unused fund from Cash Advances", active: true },
]

const DEFAULT_DEBIT: Omit<PurposeItem, "direction">[] = [
  { id: "d1", name: "Suspense Payments", description: "Payments with unclear transaction details", active: true },
  { id: "d2", name: "Simplified Receipt Paid", description: "Payments for Simplified Receipts", active: true },
  { id: "d3", name: "Other Miscellaneous Expenses", description: "Other expenses paid (one-time small amount)", active: true },
  { id: "d4", name: "Transfer between My Accounts", description: "Withdraw from my other account", active: true },
  { id: "d5", name: "A/P Paid", description: "Payments that require to match with Contacts or Proofs", active: true },
  { id: "d6", name: "Employee Benefits", description: "Payments for employee welfares", active: true },
  { id: "d7", name: "Supplies", description: "Various supplies (toner, ink, copy papers, etc.)", active: true },
  { id: "d8", name: "Travel Expenses", description: "Travel and business trip expenses", active: true },
  { id: "d9", name: "Rentals", description: "Payments for rents of real-estate, property, goods", active: true },
  { id: "d10", name: "Entertainments", description: "Expenses for maintaining business relationships", active: true },
  { id: "d11", name: "Fee & Charges", description: "Payments for the received services", active: true },
  { id: "d12", name: "Vehicle Expenses", description: "Expenses for company vehicle maintenance", active: true },
  { id: "d13", name: "Cash out to Cash Advances", description: "Cash out to a selected ledger in Cash Advances", active: true },
  { id: "d14", name: "Salaries", description: "Net pay disbursed to employees", active: true },
  { id: "d15", name: "Operating Expenses", description: "General operating costs (rent, etc.)", active: true },
  { id: "d16", name: "Utilities", description: "Internet, electricity, water", active: true },
  { id: "d17", name: "Office Supplies", description: "Stationery, consumables", active: true },
  { id: "d18", name: "Equipment", description: "Equipment & hardware", active: true },
]

interface PurposeStore {
  items: PurposeItem[]
  setItems: (direction: PurposeDirection, items: PurposeItem[]) => void
  addItem: (direction: PurposeDirection, name: string, description: string) => void
  removeItem: (id: string) => void
  toggleActive: (id: string) => void
  moveItem: (id: string, direction: "up" | "down") => void
  getByDirection: (direction: PurposeDirection) => PurposeItem[]
  getActiveByDirection: (direction: PurposeDirection) => PurposeItem[]
}

const seed: PurposeItem[] = [
  ...DEFAULT_CREDIT.map((i) => ({ ...i, direction: "credit" as const })),
  ...DEFAULT_DEBIT.map((i) => ({ ...i, direction: "debit" as const })),
]

export const usePurposeStore = create<PurposeStore>()(
  persist(
    (set, get) => ({
      items: seed,

      setItems: (direction, items) => {
        set((state) => ({
          items: [
            ...state.items.filter((i) => i.direction !== direction),
            ...items.map((i) => ({ ...i, direction })),
          ],
        }))
      },

      addItem: (direction, name, description) => {
        if (!name.trim()) return
        const id = `${direction[0]}${Date.now()}`
        set((state) => ({
          items: [...state.items, { id, name: name.trim(), description: description.trim(), active: true, direction }],
        }))
      },

      removeItem: (id) => {
        set((state) => ({ items: state.items.filter((i) => i.id !== id) }))
      },

      toggleActive: (id) => {
        set((state) => ({
          items: state.items.map((i) => (i.id === id ? { ...i, active: !i.active } : i)),
        }))
      },

      moveItem: (id, direction) => {
        const { items } = get()
        const target = items.find((i) => i.id === id)
        if (!target) return
        const bucket = items.filter((i) => i.direction === target.direction)
        const idx = bucket.findIndex((i) => i.id === id)
        const swapIdx = direction === "up" ? idx - 1 : idx + 1
        if (swapIdx < 0 || swapIdx >= bucket.length) return
        const reordered = [...bucket]
        ;[reordered[idx], reordered[swapIdx]] = [reordered[swapIdx], reordered[idx]]
        set({
          items: [
            ...items.filter((i) => i.direction !== target.direction),
            ...reordered,
          ],
        })
      },

      getByDirection: (direction) => get().items.filter((i) => i.direction === direction),
      getActiveByDirection: (direction) =>
        get().items.filter((i) => i.direction === direction && i.active),
    }),
    {
      name: "wabooks_purpose_account_store",
    }
  )
)

/**
 * React hook helpers — memoize filtered lists so consumers can use them as
 * dependencies without triggering infinite re-renders.
 */
export function usePurposesByDirection(direction: PurposeDirection): PurposeItem[] {
  const items = usePurposeStore((s) => s.items)
  return useMemo(() => items.filter((i) => i.direction === direction), [items, direction])
}

export function useActivePurposesByDirection(direction: PurposeDirection): PurposeItem[] {
  const items = usePurposeStore((s) => s.items)
  return useMemo(
    () => items.filter((i) => i.direction === direction && i.active),
    [items, direction]
  )
}
