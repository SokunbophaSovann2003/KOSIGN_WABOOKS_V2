import { create } from "zustand"
import { persist } from "zustand/middleware"
import type { CashBookEntry, CashBookEntryType } from "@/types/cashBook.types"
import type { Currency } from "@/types/common"
import { mockCashBookUSD, mockCashBookKHR } from "@/lib/mockData/cashBook.mock"
import { generateCashBookRef, nextDailySequence } from "@/lib/utils/cashRefNo"

export type NewCashBookEntryInput = {
  date: string
  description: string
  contactName?: string
  contactId?: string
  purposeAccount?: string
  entryType: Extract<CashBookEntryType, "credit" | "debit">
  amount: number
  currency: Currency
  author?: string
  attachments?: string[]
  attachedExpense?: { kind: "receipt" | "bill"; id: string; documentNo: string }
  linkedAdvanceLedgerId?: string
  linkedAdvanceTxId?: string
  sourceRef?: string
  sourceLabel?: string
}

interface CashBookStore {
  entries: CashBookEntry[]
  addEntry: (input: NewCashBookEntryInput) => CashBookEntry
  updateEntry: (id: string, patch: Partial<CashBookEntry>) => void
  deleteEntry: (id: string) => void
  deleteBySourceRef: (sourceRef: string) => number
  recalculateBalances: (currency: Currency) => void
  getByCurrency: (currency: Currency) => CashBookEntry[]
  findBySourceRef: (sourceRef: string) => CashBookEntry | undefined
}

const seed: CashBookEntry[] = [...mockCashBookUSD, ...mockCashBookKHR]

function sortByDate(entries: CashBookEntry[]): CashBookEntry[] {
  return [...entries].sort((a, b) => {
    // opening_balance ALWAYS first, closing_balance ALWAYS last
    // regardless of their date field
    const pin = (e: CashBookEntry) =>
      e.entryType === "opening_balance" ? -1 :
      e.entryType === "closing_balance" ? 1 : 0
    const pa = pin(a), pb = pin(b)
    if (pa !== pb) return pa - pb
    // Regular entries: sort by date then createdAt
    const aDate = a.date ?? ""
    const bDate = b.date ?? ""
    if (aDate !== bDate) return aDate.localeCompare(bDate)
    return (a.createdAt ?? "").localeCompare(b.createdAt ?? "")
  })
}

function recompute(entries: CashBookEntry[], currency: Currency): CashBookEntry[] {
  const inScope = entries.filter((e) => e.currency === currency)
  const others = entries.filter((e) => e.currency !== currency)
  const sorted = sortByDate(inScope)

  const opening = sorted.find((e) => e.entryType === "opening_balance")
  let running = opening?.balance ?? 0

  const recomputed = sorted.map((e) => {
    if (e.entryType === "opening_balance") {
      running = e.balance
      return e
    }
    if (e.entryType === "closing_balance") {
      return { ...e, balance: running }
    }
    running = running + (e.credit || 0) - (e.debit || 0)
    return { ...e, balance: running }
  })

  return [...others, ...recomputed]
}

export const useCashBookStore = create<CashBookStore>()(
  persist(
    (set, get) => ({
      entries: seed,

      addEntry: (input) => {
        const { entries } = get()
        const refDate = new Date(input.date)
        const sameCurrencyRefs = entries
          .filter((e) => e.currency === input.currency)
          .map((e) => e.referenceNo ?? "")
        const seq = nextDailySequence(sameCurrencyRefs, refDate, input.entryType)
        const referenceNo = generateCashBookRef(input.entryType, refDate, seq)

        const entry: CashBookEntry = {
          id: `cb_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          date: input.date,
          referenceNo,
          description: input.description,
          contactName: input.contactName,
          contactId: input.contactId,
          purposeAccount: input.purposeAccount,
          entryType: input.entryType,
          debit: input.entryType === "debit" ? input.amount : 0,
          credit: input.entryType === "credit" ? input.amount : 0,
          balance: 0,
          currency: input.currency,
          author: input.author || "Admin",
          createdAt: new Date().toISOString(),
          lastModifiedAt: new Date().toISOString(),
          lastModifiedBy: input.author || "Admin",
          attachments: input.attachments,
          attachedExpense: input.attachedExpense,
          linkedAdvanceLedgerId: input.linkedAdvanceLedgerId,
          linkedAdvanceTxId: input.linkedAdvanceTxId,
          sourceRef: input.sourceRef,
          sourceLabel: input.sourceLabel,
        }

        const next = recompute([...entries, entry], input.currency)
        set({ entries: next })
        return next.find((e) => e.id === entry.id)!
      },

      updateEntry: (id, patch) => {
        const { entries } = get()
        const target = entries.find((e) => e.id === id)
        if (!target) return
        const stamped = {
          ...patch,
          lastModifiedAt: new Date().toISOString(),
          lastModifiedBy: patch.author ?? target.author ?? "Admin",
        }
        const merged = entries.map((e) => (e.id === id ? { ...e, ...stamped } : e))
        const next = recompute(merged, target.currency)
        set({ entries: next })

        if (target.linkedAdvanceLedgerId && target.linkedAdvanceTxId) {
          import("@/stores/cashAdvancesStore").then(({ useCashAdvancesStore }) => {
            const adv = useCashAdvancesStore.getState()
            const ledger = adv.getLedger(target.linkedAdvanceLedgerId!)
            const advTx = ledger?.transactions.find((t) => t.id === target.linkedAdvanceTxId)
            if (!advTx) return
            const newAmount = patch.debit ?? patch.credit
            const advancePatch: Record<string, unknown> = {}
            if (patch.date !== undefined && patch.date !== advTx.date) advancePatch.date = patch.date
            if (patch.description !== undefined && patch.description !== advTx.description) advancePatch.description = patch.description
            if (patch.contactName !== undefined && patch.contactName !== advTx.name) advancePatch.name = patch.contactName
            if (newAmount !== undefined && newAmount !== advTx.amount) advancePatch.amount = newAmount
            if (Object.keys(advancePatch).length > 0) {
              adv.updateTransaction(target.linkedAdvanceLedgerId!, advTx.id, advancePatch as never)
            }
          })
        }
      },

      deleteEntry: (id) => {
        const { entries } = get()
        const target = entries.find((e) => e.id === id)
        if (!target) return
        if (target.linkedAdvanceLedgerId && target.linkedAdvanceTxId) {
          import("@/stores/cashAdvancesStore").then(({ useCashAdvancesStore }) => {
            const adv = useCashAdvancesStore.getState()
            const ledger = adv.getLedger(target.linkedAdvanceLedgerId!)
            const advTx = ledger?.transactions.find((t) => t.id === target.linkedAdvanceTxId)
            if (advTx) {
              adv.updateTransaction(target.linkedAdvanceLedgerId!, advTx.id, {
                linkedCashBookEntryId: undefined,
              })
              adv.deleteTransaction(target.linkedAdvanceLedgerId!, advTx.id)
            }
          })
        }
        const filtered = entries.filter((e) => e.id !== id)
        const next = recompute(filtered, target.currency)
        set({ entries: next })
      },

      deleteBySourceRef: (sourceRef) => {
        const { entries } = get()
        const matches = entries.filter((e) => e.sourceRef === sourceRef)
        if (matches.length === 0) return 0
        const filtered = entries.filter((e) => e.sourceRef !== sourceRef)
        const currencies = Array.from(new Set(matches.map((m) => m.currency)))
        let next = filtered
        for (const c of currencies) next = recompute(next, c)
        set({ entries: next })
        return matches.length
      },

      recalculateBalances: (currency) => {
        set({ entries: recompute(get().entries, currency) })
      },

      getByCurrency: (currency) => {
        return sortByDate(get().entries.filter((e) => e.currency === currency))
      },

      findBySourceRef: (sourceRef) => {
        return get().entries.find((e) => e.sourceRef === sourceRef)
      },
    }),
    {
      name: "wabooks_cashbook_store",
      onRehydrateStorage: () => (state) => {
        if (!state) return
        let entries = state.entries
        entries = recompute(entries, "USD")
        entries = recompute(entries, "KHR")
        state.entries = entries
      },
    }
  )
)
