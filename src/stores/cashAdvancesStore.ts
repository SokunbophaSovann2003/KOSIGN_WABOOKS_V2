import { create } from "zustand"
import { persist } from "zustand/middleware"
import type {
  CashAdvanceLedger,
  CashAdvanceTransaction,
  CashAdvanceSettlement,
  CashAdvanceRequest,
  CashAdvanceTxType,
  SignatureRow,
  ApprovalAction,
} from "@/types/cashAdvances.types"
import type { Currency } from "@/types/common"
import { mockCashAdvances } from "@/lib/mockData/cashAdvances.mock"
import {
  generateSettlementDocNo,
  nextSettlementSequence,
  generateRequestDocNo,
  nextRequestSequence,
} from "@/lib/utils/cashRefNo"
import { useCashBookStore } from "@/stores/cashBookStore"
import { format } from "date-fns"

export type NewLedgerInput = {
  name: string
  currency: Currency
  bankAccount?: string
  paymentMethod?: string
  assignees: string[]
  colorBar?: string
  isActive?: boolean
}

export type NewAdvanceTxInput = {
  ledgerId: string
  date: string
  name: string
  amount: number
  type: CashAdvanceTxType
  purposeAccount?: string
  description?: string
  reference?: string
  linkedCashBookEntryId?: string
}

export interface CreateSettlementOptions {
  subject?: string
  description?: string
  signatures?: SignatureRow
}

export interface CreateRequestOptions {
  subject?: string
  description?: string
  beneficiaryAccount?: string
  scheduledDate?: string
  signatures?: SignatureRow
}

interface CashAdvancesStore {
  ledgers: CashAdvanceLedger[]
  addLedger: (input: NewLedgerInput) => CashAdvanceLedger
  updateLedger: (id: string, patch: Partial<CashAdvanceLedger>) => void
  deleteLedger: (id: string) => void
  addTransaction: (input: NewAdvanceTxInput) => CashAdvanceTransaction | null
  updateTransaction: (ledgerId: string, txId: string, patch: Partial<CashAdvanceTransaction>) => void
  deleteTransaction: (ledgerId: string, txId: string) => void
  createSettlement: (
    ledgerId: string,
    transactionIds: string[],
    requestedBy: string,
    options?: CreateSettlementOptions,
  ) => CashAdvanceSettlement | null
  deleteSettlement: (ledgerId: string, settlementId: string) => void
  createRequest: (
    ledgerId: string,
    transactionId: string,
    requestedBy: string,
    options?: CreateRequestOptions,
  ) => CashAdvanceRequest | null
  deleteRequest: (ledgerId: string, requestId: string) => void
  approveRequest: (
    ledgerId: string,
    requestId: string,
    approverName: string,
    comment?: string,
  ) => CashAdvanceRequest | null
  rejectRequest: (
    ledgerId: string,
    requestId: string,
    approverName: string,
    reason: string,
  ) => CashAdvanceRequest | null
  getLedger: (id: string) => CashAdvanceLedger | undefined
}

function recomputeLedger(ledger: CashAdvanceLedger): CashAdvanceLedger {
  const sorted = [...ledger.transactions].sort((a, b) => a.date.localeCompare(b.date))
  let running = 0
  const withBalances = sorted.map((tx) => {
    running = running + (tx.type === "Credit" ? tx.amount : -tx.amount)
    return { ...tx, balance: running }
  })
  const last = withBalances[withBalances.length - 1]
  return {
    ...ledger,
    transactions: withBalances,
    balance: running,
    lastTxDate: last?.date ?? ledger.lastTxDate,
    lastTxAmount: last?.amount ?? ledger.lastTxAmount,
    lastTxType: last?.type ?? ledger.lastTxType,
  }
}

export const useCashAdvancesStore = create<CashAdvancesStore>()(
  persist(
    (set, get) => ({
      ledgers: mockCashAdvances,

      addLedger: (input) => {
        const ledger: CashAdvanceLedger = {
          id: `adv_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          name: input.name,
          balance: 0,
          currency: input.currency,
          lastTxDate: "",
          lastTxAmount: 0,
          lastTxType: "Debit",
          paymentMethod: input.paymentMethod ?? "",
          assignees: input.assignees,
          isActive: input.isActive ?? true,
          colorBar: input.colorBar ?? "#3B82F6",
          bankAccount: input.bankAccount ?? "",
          transactions: [],
          settlements: [],
          requests: [],
        }
        set((s) => ({ ledgers: [...s.ledgers, ledger] }))
        return ledger
      },

      updateLedger: (id, patch) => {
        set((s) => ({
          ledgers: s.ledgers.map((l) => (l.id === id ? { ...l, ...patch } : l)),
        }))
      },

      deleteLedger: (id) => {
        set((s) => ({ ledgers: s.ledgers.filter((l) => l.id !== id) }))
      },

      addTransaction: (input) => {
        const ledger = get().ledgers.find((l) => l.id === input.ledgerId)
        if (!ledger) return null

        const tx: CashAdvanceTransaction = {
          id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          date: input.date,
          name: input.name,
          amount: input.amount,
          balance: 0,
          purposeAccount: input.purposeAccount ?? "",
          description: input.description ?? "",
          reference: input.reference ?? "",
          type: input.type,
          linkedCashBookEntryId: input.linkedCashBookEntryId,
        }
        const updated = recomputeLedger({
          ...ledger,
          transactions: [...ledger.transactions, tx],
        })
        set((s) => ({
          ledgers: s.ledgers.map((l) => (l.id === ledger.id ? updated : l)),
        }))
        return updated.transactions.find((t) => t.id === tx.id) ?? null
      },

      updateTransaction: (ledgerId, txId, patch) => {
        const ledger = get().ledgers.find((l) => l.id === ledgerId)
        if (!ledger) return
        const before = ledger.transactions.find((t) => t.id === txId)
        if (!before) return
        if (before.settlementId) return // settled — locked, cannot be modified
        const merged = ledger.transactions.map((t) =>
          t.id === txId ? { ...t, ...patch } : t,
        )
        const updated = recomputeLedger({ ...ledger, transactions: merged })
        set((s) => ({
          ledgers: s.ledgers.map((l) => (l.id === ledgerId ? updated : l)),
        }))

        if (before.linkedCashBookEntryId) {
          const cb = useCashBookStore.getState()
          const entry = cb.entries.find((e) => e.id === before.linkedCashBookEntryId)
          if (entry) {
            const after = updated.transactions.find((t) => t.id === txId)!
            const cbPatch: Record<string, unknown> = {}
            if (patch.date !== undefined && after.date !== entry.date) cbPatch.date = after.date
            if (patch.description !== undefined && (after.description ?? "") !== (entry.description ?? "")) cbPatch.description = after.description
            if (patch.name !== undefined && after.name !== entry.contactName) cbPatch.contactName = after.name
            if (patch.amount !== undefined) {
              if (entry.entryType === "debit" && after.amount !== entry.debit) cbPatch.debit = after.amount
              if (entry.entryType === "credit" && after.amount !== entry.credit) cbPatch.credit = after.amount
            }
            if (Object.keys(cbPatch).length > 0) {
              cb.updateEntry(entry.id, cbPatch as never)
            }
          }
        }
      },

      deleteTransaction: (ledgerId, txId) => {
        const ledger = get().ledgers.find((l) => l.id === ledgerId)
        if (!ledger) return
        const tx = ledger.transactions.find((t) => t.id === txId)
        if (tx?.settlementId) return // settled — locked, cannot be deleted
        if (tx?.linkedCashBookEntryId) {
          useCashBookStore.getState().deleteEntry(tx.linkedCashBookEntryId)
        }
        const filtered = ledger.transactions.filter((t) => t.id !== txId)
        const updated = recomputeLedger({ ...ledger, transactions: filtered })
        set((s) => ({
          ledgers: s.ledgers.map((l) => (l.id === ledgerId ? updated : l)),
        }))
      },

      createSettlement: (ledgerId, transactionIds, requestedBy, options) => {
        const ledger = get().ledgers.find((l) => l.id === ledgerId)
        if (!ledger || transactionIds.length === 0) return null

        const txs = ledger.transactions.filter((t) => transactionIds.includes(t.id) && !t.settlementId)
        if (txs.length === 0) return null

        const sortedAll = [...ledger.transactions].sort((a, b) => a.date.localeCompare(b.date))
        const firstSelectedIdx = sortedAll.findIndex((t) => transactionIds.includes(t.id))
        const balanceForwarded = firstSelectedIdx > 0 ? sortedAll[firstSelectedIdx - 1].balance : 0

        const totalCredit = txs.filter((t) => t.type === "Credit").reduce((s, t) => s + t.amount, 0)
        const totalDebit = txs.filter((t) => t.type === "Debit").reduce((s, t) => s + t.amount, 0)
        const totalAmount = totalCredit - totalDebit
        const endingBalance = balanceForwarded + totalAmount

        const now = new Date()
        const allDocNos = get().ledgers.flatMap((l) => l.settlements.map((s) => s.documentNo))
        const seq = nextSettlementSequence(allDocNos, now)
        const documentNo = generateSettlementDocNo(now, seq)
        const currencySymbol = ledger.currency === "USD" ? "$" : "R"
        const defaultSubject = `Cash Advances Statement of ${txs.length} transaction(s), ${totalAmount < 0 ? "-" : ""}${currencySymbol}${Math.abs(totalAmount).toLocaleString(undefined, { minimumFractionDigits: ledger.currency === "USD" ? 2 : 0 })}`

        const settlement: CashAdvanceSettlement = {
          id: `set_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          date: format(now, "dd-MM-yyyy"),
          documentNo,
          subject: options?.subject?.trim() || defaultSubject,
          description: options?.description?.trim() || defaultSubject,
          noOfTransactions: txs.length,
          totalAmount,
          balanceForwarded,
          totalCredit,
          totalDebit,
          endingBalance,
          signatures: options?.signatures,
          requestedOn: format(now, "dd-MM-yyyy HH:mm:ss"),
          requestedBy,
          transactionIds,
        }

        const updated: CashAdvanceLedger = {
          ...ledger,
          transactions: ledger.transactions.map((t) =>
            transactionIds.includes(t.id) ? { ...t, settlementId: settlement.id } : t,
          ),
          settlements: [...ledger.settlements, settlement],
        }

        set((s) => ({
          ledgers: s.ledgers.map((l) => (l.id === ledgerId ? updated : l)),
        }))
        return settlement
      },

      deleteSettlement: (ledgerId, settlementId) => {
        const ledger = get().ledgers.find((l) => l.id === ledgerId)
        if (!ledger) return
        const updated: CashAdvanceLedger = {
          ...ledger,
          transactions: ledger.transactions.map((t) =>
            t.settlementId === settlementId ? { ...t, settlementId: undefined } : t,
          ),
          settlements: ledger.settlements.filter((s) => s.id !== settlementId),
        }
        set((s) => ({
          ledgers: s.ledgers.map((l) => (l.id === ledgerId ? updated : l)),
        }))
      },

      createRequest: (ledgerId, transactionId, requestedBy, options) => {
        const ledger = get().ledgers.find((l) => l.id === ledgerId)
        if (!ledger) return null
        const tx = ledger.transactions.find((t) => t.id === transactionId)
        if (!tx) return null

        const now = new Date()
        const allDocNos = get().ledgers.flatMap((l) => (l.requests ?? []).map((r) => r.documentNo))
        const seq = nextRequestSequence(allDocNos, now)
        const documentNo = generateRequestDocNo(now, seq)
        const currencySymbol = ledger.currency === "USD" ? "$" : "R"
        const defaultSubject = `Request the Cash Advances for 1 transaction(s), ${currencySymbol}${tx.amount.toLocaleString(undefined, { minimumFractionDigits: ledger.currency === "USD" ? 2 : 0 })}`

        const request: CashAdvanceRequest = {
          id: `req_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          date: format(now, "dd-MM-yyyy"),
          documentNo,
          subject: options?.subject?.trim() || defaultSubject,
          description: options?.description?.trim() || defaultSubject,
          beneficiaryAccount: options?.beneficiaryAccount?.trim() || "",
          scheduledDate: options?.scheduledDate?.trim() || "",
          requestingAmount: tx.amount,
          noOfRequests: 1,
          signatures: options?.signatures,
          requestedOn: format(now, "dd-MM-yyyy HH:mm:ss"),
          requestedBy,
          transactionId,
          status: "Pending",
          approvalHistory: [],
        }

        const updated: CashAdvanceLedger = {
          ...ledger,
          requests: [...(ledger.requests ?? []), request],
        }

        set((s) => ({
          ledgers: s.ledgers.map((l) => (l.id === ledgerId ? updated : l)),
        }))
        return request
      },

      deleteRequest: (ledgerId, requestId) => {
        const ledger = get().ledgers.find((l) => l.id === ledgerId)
        if (!ledger) return
        const updated: CashAdvanceLedger = {
          ...ledger,
          requests: (ledger.requests ?? []).filter((r) => r.id !== requestId),
        }
        set((s) => ({
          ledgers: s.ledgers.map((l) => (l.id === ledgerId ? updated : l)),
        }))
      },

      approveRequest: (ledgerId, requestId, approverName, comment) => {
        const ledger = get().ledgers.find((l) => l.id === ledgerId)
        if (!ledger) return null
        const request = (ledger.requests ?? []).find((r) => r.id === requestId)
        if (!request) return null
        if (request.status !== "Pending") return null

        const action: ApprovalAction = {
          id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          action: "Approved",
          by: approverName,
          at: format(new Date(), "dd-MM-yyyy HH:mm:ss"),
          comment: comment?.trim() || undefined,
        }
        const updatedRequest: CashAdvanceRequest = {
          ...request,
          status: "Approved",
          approvalHistory: [...(request.approvalHistory ?? []), action],
        }
        const updated: CashAdvanceLedger = {
          ...ledger,
          requests: (ledger.requests ?? []).map((r) =>
            r.id === requestId ? updatedRequest : r,
          ),
        }
        set((s) => ({
          ledgers: s.ledgers.map((l) => (l.id === ledgerId ? updated : l)),
        }))
        return updatedRequest
      },

      rejectRequest: (ledgerId, requestId, approverName, reason) => {
        const ledger = get().ledgers.find((l) => l.id === ledgerId)
        if (!ledger) return null
        const request = (ledger.requests ?? []).find((r) => r.id === requestId)
        if (!request) return null
        if (request.status !== "Pending") return null

        const action: ApprovalAction = {
          id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          action: "Rejected",
          by: approverName,
          at: format(new Date(), "dd-MM-yyyy HH:mm:ss"),
          comment: reason.trim(),
        }
        const updatedRequest: CashAdvanceRequest = {
          ...request,
          status: "Rejected",
          approvalHistory: [...(request.approvalHistory ?? []), action],
        }
        const updated: CashAdvanceLedger = {
          ...ledger,
          requests: (ledger.requests ?? []).map((r) =>
            r.id === requestId ? updatedRequest : r,
          ),
        }
        set((s) => ({
          ledgers: s.ledgers.map((l) => (l.id === ledgerId ? updated : l)),
        }))
        return updatedRequest
      },

      getLedger: (id) => get().ledgers.find((l) => l.id === id),
    }),
    { name: "wabooks_cash_advances_store" },
  ),
)
