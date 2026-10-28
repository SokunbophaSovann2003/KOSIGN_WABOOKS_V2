import { useCashBookStore, type NewCashBookEntryInput } from "@/stores/cashBookStore"
import { useCashAdvancesStore } from "@/stores/cashAdvancesStore"
import { adjustContactBalance } from "@/lib/api/contacts"
import { mockBills, saveBills } from "@/lib/mockData/bills.mock"

/**
 * Mark an attached Bill as Paid (direction="apply") or revert to Open (direction="reverse").
 * Receipts have no "Paid" status so they are intentionally skipped.
 */
export function applyExpenseAttachmentStatus(
  kind: "receipt" | "bill",
  id: string,
  direction: "apply" | "reverse",
): void {
  if (kind !== "bill") return
  const idx = mockBills.findIndex((b) => b.id === id)
  if (idx === -1) return
  mockBills[idx] = {
    ...mockBills[idx],
    status: direction === "apply" ? "Paid" : "Open",
  }
  saveBills()
}

export const ADVANCE_OUT_PURPOSE = "Cash out to Cash Advances"
export const ADVANCE_REPAY_PURPOSE = "Repaid from Cash Advances"

/**
 * Apply or reverse the AR/AP effect of a Cash Book entry on a contact.
 * Credit → AR decreases (apply) / increases (reverse).
 * Debit  → AP decreases (apply) / increases (reverse).
 */
export function applyCashBookContactBalance(
  contactId: string,
  entryType: "credit" | "debit",
  amount: number,
  direction: "apply" | "reverse",
): void {
  const sign = direction === "apply" ? -1 : 1
  if (entryType === "credit") {
    adjustContactBalance(contactId, sign * amount, 0)
  } else {
    adjustContactBalance(contactId, 0, sign * amount)
  }
}

export function isAdvanceLinkedPurpose(purpose?: string): boolean {
  return purpose === ADVANCE_OUT_PURPOSE || purpose === ADVANCE_REPAY_PURPOSE
}

export function recordCashBookWithAdvanceMirror(
  input: NewCashBookEntryInput,
  advanceLedgerId?: string,
) {
  const cb = useCashBookStore.getState()
  const adv = useCashAdvancesStore.getState()

  if (!isAdvanceLinkedPurpose(input.purposeAccount) || !advanceLedgerId) {
    return cb.addEntry(input)
  }

  const ledger = adv.getLedger(advanceLedgerId)
  if (!ledger) return cb.addEntry(input)

  const advTxType =
    input.purposeAccount === ADVANCE_OUT_PURPOSE ? "Debit" : "Credit"

  const cbEntry = cb.addEntry({ ...input, linkedAdvanceLedgerId: advanceLedgerId })

  const advTx = adv.addTransaction({
    ledgerId: advanceLedgerId,
    date: input.date,
    name: input.contactName || ledger.name,
    amount: input.amount,
    type: advTxType,
    purposeAccount: input.purposeAccount,
    description: input.description,
    reference: cbEntry.referenceNo,
    linkedCashBookEntryId: cbEntry.id,
  })

  if (advTx) {
    cb.updateEntry(cbEntry.id, { linkedAdvanceTxId: advTx.id })
  }

  return cbEntry
}

export function recordAdvanceWithCashBookMirror(
  ledgerId: string,
  input: {
    date: string
    name: string
    amount: number
    type: "Debit" | "Credit"
    purposeAccount?: string
    description?: string
  },
  reflectOnCashBook: boolean,
) {
  const adv = useCashAdvancesStore.getState()
  const cb = useCashBookStore.getState()

  const ledger = adv.getLedger(ledgerId)
  if (!ledger) return null

  const advTx = adv.addTransaction({
    ledgerId,
    date: input.date,
    name: input.name,
    amount: input.amount,
    type: input.type,
    purposeAccount: input.purposeAccount,
    description: input.description,
  })

  if (!advTx || !reflectOnCashBook) return advTx

  const cbType = input.type === "Debit" ? "debit" : "credit"
  const purpose = input.type === "Debit" ? ADVANCE_OUT_PURPOSE : ADVANCE_REPAY_PURPOSE

  const cbEntry = cb.addEntry({
    date: input.date,
    description: input.description || `${ledger.name} - ${purpose}`,
    contactName: input.name,
    purposeAccount: purpose,
    entryType: cbType,
    amount: input.amount,
    currency: ledger.currency,
    linkedAdvanceLedgerId: ledgerId,
    linkedAdvanceTxId: advTx.id,
  })

  adv.updateTransaction(ledgerId, advTx.id, {
    linkedCashBookEntryId: cbEntry.id,
    reference: cbEntry.referenceNo,
  })

  return advTx
}
