"use client"

import { useState, useMemo, useEffect } from "react"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog"
import {
  Popover, PopoverContent, PopoverTrigger,
} from "@/components/ui/popover"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import { ChevronUp, ChevronDown, Info } from "lucide-react"
import { toast } from "@/lib/ui/app-toast"
import { ContactCombobox } from "@/components/shared/ContactCombobox"
import { SearchSelect } from "@/components/shared/SearchSelect"
import { mockLoans } from "@/lib/mockData/loans.mock"
import { mockProjects } from "@/lib/mockData/projects.mock"
import { mockTimeDeposits } from "@/lib/mockData/timeDeposits.mock"
import { mockCashAdvances } from "@/lib/mockData/cashAdvances.mock"
import { mockBankTransactions } from "@/lib/mockData/bankTransactions.mock"
import { useActivePurposesByDirection } from "@/stores/purposeAccountStore"
import { useBankAutoMatchStore } from "@/stores/bankAutoMatchStore"
import { cn } from "@/lib/utils"
import { useTranslation } from "@/hooks/useTranslation"
import type { TranslationKey } from "@/hooks/useTranslation"

export interface ConfirmOverrides {
  fromName?: string
  fromContactId?: string
  purpose?: string
  projectSite?: string
  description?: string
  received?: number
  fee?: number
  discount?: number
  loanAccountId?: string
  depositAccountId?: string
  cashAdvanceLedgerId?: string
}

export type PurposeType =
  | "ar-received"
  | "advance-received"
  | "loan-borrowing"
  | "deposit-matured"
  | "interest-earnings"
  | "transfer-between-accounts"
  | "deposit-from-cashbook"
  | "repaid-from-cash-advances"
  | "other-transactions"

export const PURPOSE_GROUPS = [
  {
    label: "A/R Collections",
    items: [
      { key: "ar-received" as PurposeType, label: "A/R Received" },
      { key: "advance-received" as PurposeType, label: "Advance Received" },
    ],
  },
  {
    label: "Banking Transactions",
    items: [
      { key: "loan-borrowing" as PurposeType, label: "Loan Borrowing" },
      { key: "deposit-matured" as PurposeType, label: "Deposit Matured" },
      { key: "interest-earnings" as PurposeType, label: "Interest Earnings" },
      { key: "transfer-between-accounts" as PurposeType, label: "Transfer between My Accounts" },
    ],
  },
  {
    label: "Cash Deposit",
    items: [
      { key: "deposit-from-cashbook" as PurposeType, label: "Deposit from Cash Book" },
      { key: "repaid-from-cash-advances" as PurposeType, label: "Repaid from Cash Advances" },
    ],
  },
  {
    label: "Other Transactions",
    items: [
      { key: "other-transactions" as PurposeType, label: "Other Transactions" },
    ],
  },
]

// ── Shared helpers ───────────────────────────────────────────────────────────
function FieldRow({ label, required, children, labelWidth = "140px" }: { label: string; required?: boolean; children: React.ReactNode; labelWidth?: string }) {
  return (
    <div className="grid items-center gap-3" style={{ gridTemplateColumns: `${labelWidth} 1fr` }}>
      <Label className="text-sm text-left">
        {label}{required && <span className="text-red-500 ml-0.5">•</span>}
      </Label>
      <div>{children}</div>
    </div>
  )
}

export function BulkFieldRow({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[120px_1fr] items-center gap-3">
      <Label className="text-sm font-bold text-left">
        {label}{required && <span className="text-red-500 ml-0.5">•</span>}
      </Label>
      <div>{children}</div>
    </div>
  )
}

function AmountInput({ value, onChange, placeholder, sym }: { value: string; onChange: (v: string) => void; placeholder?: string; sym?: string }) {
  return (
    <div className="relative">
      {sym && <span className="absolute left-2.5 top-2 text-sm text-gray-500">{sym}</span>}
      <Input
        type="number"
        min="0"
        step="0.01"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder || "0.00"}
        className={cn("h-[30px]", sym && "pl-6")}
      />
    </div>
  )
}

function TxnHeader({ date, accountNo, remarks, amount, sym, dec, color = "blue" }: {
  date?: string; accountNo?: string; remarks?: string
  amount?: number; sym: string; dec: number
  color?: "blue" | "red"
}) {
  if (!date && !accountNo) return null
  return (
    <div className="bg-gray-50 rounded-lg px-4 py-3 flex items-start justify-between gap-4">
      <div>
        <div className="text-xs text-gray-400 mb-0.5">{date}</div>
        <div className="text-sm font-medium text-gray-800">{accountNo}</div>
      </div>
      <div className="text-right shrink-0">
        {remarks && <div className="text-xs text-gray-500 mb-0.5 max-w-[260px] text-right">{remarks}</div>}
        {amount !== undefined && (
          <div className={`text-base font-bold ${color === "red" ? "text-red-600" : "text-blue-600"}`}>
            {sym}{amount.toLocaleString(undefined, { minimumFractionDigits: dec })}
          </div>
        )}
      </div>
    </div>
  )
}

export interface PurposeGroupDef {
  label: string
  items: Array<{ key: string; label: string }>
}

// ── Shared purpose groups list (accordion) ───────────────────────────────────
const GROUP_LABEL_KEYS: Record<string, string> = {
  "A/R Collections": "groupArCollections",
  "Banking Transactions": "groupBankingTransactions",
  "Cash Deposit": "groupCashDeposit",
  "Other Transactions": "groupOtherTransactions",
}

const ITEM_LABEL_KEYS: Record<string, string> = {
  "ar-received": "arReceived",
  "advance-received": "advanceReceived",
  "loan-borrowing": "loanBorrowing",
  "deposit-matured": "depositMatured",
  "interest-earnings": "interestEarnings",
  "transfer-between-accounts": "transferBetweenAccounts",
  "deposit-from-cashbook": "depositFromCashBook",
  "repaid-from-cash-advances": "repaidFromCashAdvances",
  "other-transactions": "otherTransactions",
}

export function PurposeGroupsList({ onSelect, groups = PURPOSE_GROUPS }: {
  onSelect: (p: string) => void
  groups?: PurposeGroupDef[]
}) {
  const { t } = useTranslation()
  const [openGroup, setOpenGroup] = useState<string | null>(groups[0]?.label ?? null)
  const groupLabel = (label: string) =>
    GROUP_LABEL_KEYS[label] ? t(`banking.creditConfirmPurpose.${GROUP_LABEL_KEYS[label]}` as TranslationKey) : label
  const itemLabel = (key: string, fallback: string) =>
    ITEM_LABEL_KEYS[key] ? t(`banking.creditConfirmPurpose.${ITEM_LABEL_KEYS[key]}` as TranslationKey) : fallback
  return (
    <div className="overflow-hidden rounded-md border border-gray-200">
      {groups.map((group) => {
        const isOpen = openGroup === group.label
        return (
          <div key={group.label} className="border-b border-gray-200 last:border-0">
            <button
              type="button"
              className={cn(
                "w-full flex items-center justify-between px-3 py-2.5 text-sm font-semibold transition-colors",
                isOpen ? "bg-white text-gray-900" : "bg-gray-100 text-gray-500 hover:bg-gray-200"
              )}
              onClick={() => setOpenGroup(isOpen ? null : group.label)}
            >
              <span>{groupLabel(group.label)}</span>
              {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
            {isOpen && (
              <div>
                {group.items.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    className="w-full text-left px-5 py-2.5 text-sm text-gray-700 hover:bg-gray-50 border-b border-gray-100 last:border-0"
                    onClick={() => onSelect(item.key)}
                  >
                    {itemLabel(item.key, item.label)}
                  </button>
                ))}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

// ── A/R Received Dialog ──────────────────────────────────────────────────────
function ArReceivedDialog({
  open, onOpenChange, creditAmount, currency, accountNo, date, remarks, onConfirm,
}: {
  open: boolean; onOpenChange: (v: boolean) => void
  creditAmount?: number; currency: "USD" | "KHR"
  accountNo?: string; date?: string; remarks?: string
  onConfirm: (overrides: ConfirmOverrides) => void
}) {
  const { t } = useTranslation()
  const sym = currency === "USD" ? "$" : "R"
  const dec = currency === "USD" ? 2 : 0
  const [contactId, setContactId] = useState("")
  const [contactName, setContactName] = useState("")
  const [taxId, setTaxId] = useState("")
  const [description, setDescription] = useState("")
  const [fee, setFee] = useState("")
  const [discount, setDiscount] = useState("")
  const [autoMatch, setAutoMatch] = useState(false)

  const { getRule, setRule } = useBankAutoMatchStore()

  useEffect(() => {
    if (!open || !accountNo) return
    const rule = getRule(accountNo)
    if (rule && !contactId) {
      setContactId(rule.contactId)
      setContactName(rule.contactName)
    }
  }, [open, accountNo]) // eslint-disable-line react-hooks/exhaustive-deps

  const [projectSite, setProjectSite] = useState("")

  const collected = useMemo(() => {
    if (creditAmount === undefined) return undefined
    const f = parseFloat(fee) || 0
    const d = parseFloat(discount) || 0
    // Legacy A/R settlement: Collected = deposit + fee + discount (both added).
    return creditAmount + f + d
  }, [creditAmount, fee, discount])

  function reset() {
    setContactId(""); setContactName(""); setTaxId("")
    setProjectSite(""); setDescription(""); setFee(""); setDiscount(""); setAutoMatch(false)
  }

  function handleSave() {
    if (!contactId) { toast.error(t("banking.creditConfirmPurpose.nameRequired")); return }
    // Legacy WBE6043: the collected/received amount must equal the credit (deposit) amount.
    if (collected !== undefined && creditAmount !== undefined && Math.round((collected - creditAmount) * 100) !== 0) {
      toast.error(t("banking.creditConfirmPurpose.receivedMustEqualCredit")); return
    }
    if (autoMatch && accountNo) setRule(accountNo, { contactId, contactName })
    onConfirm({
      fromContactId: contactId,
      fromName: contactName,
      purpose: "A/R Received",
      projectSite: projectSite || undefined,
      description,
      fee: parseFloat(fee) || 0,
      discount: parseFloat(discount) || 0,
      received: collected,
    })
    reset(); onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) reset(); onOpenChange(v) }}>
      <DialogContent className="w-[860px] max-w-[860px] h-[470px]">
        <DialogHeader><DialogTitle>{t("banking.creditConfirmPurpose.arReceived")}</DialogTitle></DialogHeader>
        <div className="space-y-5">
          <TxnHeader date={date} accountNo={accountNo} remarks={remarks} amount={creditAmount} sym={sym} dec={dec} />
          <FieldRow label={t("banking.creditConfirmPurpose.name")} required labelWidth="100px">
            <div className="flex items-center gap-3">
              <div className="w-[256px]">
                <ContactCombobox
                  value={contactId}
                  onSelect={(c) => { setContactId(c.id); setContactName(c.displayName); setTaxId(c.taxId || "") }}
                  placeholder={t("banking.creditConfirmPurpose.searchContactsName")}
                  fallbackLabel={contactName}
                />
              </div>
              <span className="text-sm text-blue-600 whitespace-nowrap shrink-0">{t("banking.creditConfirmPurpose.taxId")}: {taxId}</span>
            </div>
          </FieldRow>
          <FieldRow label={t("banking.creditConfirmPurpose.projectSite")} labelWidth="100px">
            <div className="w-[256px]">
              <SearchSelect
                value={projectSite}
                onChange={setProjectSite}
                options={mockProjects.map((p) => ({ value: p.name, label: p.name }))}
                placeholder={t("banking.creditConfirmPurpose.pleaseSelect")}
                icon="chevron"
              />
            </div>
          </FieldRow>
          <FieldRow label={t("banking.creditConfirmPurpose.description")} labelWidth="100px">
            <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder={t("banking.creditConfirmPurpose.inputDetails")} className="w-[256px]" />
          </FieldRow>
          {/* Fee / Discount / Collected — segmented label+value box (mirrors the
              Simple Debit Confirmation footer concept: gray label cells + value cells). */}
          <div className="grid grid-cols-[auto_1fr_auto_1fr_auto_1fr] border border-gray-200 rounded-md overflow-hidden text-sm">
            <div className="bg-gray-50 px-4 py-3 flex items-center whitespace-nowrap text-gray-500">{t("banking.creditConfirmPurpose.feePlus")}</div>
            <div className="px-2 flex items-center">
              <Input type="number" min="0" step="0.01" value={fee} onChange={(e) => setFee(e.target.value)} className="text-right bg-white focus-visible:ring-0" placeholder="0.00" />
            </div>
            <div className="bg-gray-50 px-4 py-3 flex items-center whitespace-nowrap text-gray-500">{t("banking.creditConfirmPurpose.discountPlus")}</div>
            <div className="px-2 flex items-center">
              <Input type="number" min="0" step="0.01" value={discount} onChange={(e) => setDiscount(e.target.value)} className="text-right bg-white focus-visible:ring-0" placeholder="0.00" />
            </div>
            <div className="bg-gray-50 px-4 py-3 flex items-center whitespace-nowrap text-gray-500">{t("banking.creditConfirmPurpose.collected")}</div>
            <div className="px-2 flex items-center">
              <Input
                type="text"
                value={collected !== undefined ? `${sym}${collected.toLocaleString(undefined, { minimumFractionDigits: dec, maximumFractionDigits: dec })}` : ""}
                readOnly
                className="text-right bg-gray-100 cursor-default focus-visible:ring-0"
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Checkbox id="ar-auto" checked={autoMatch} onCheckedChange={(v) => setAutoMatch(v === true)} />
            <Label htmlFor="ar-auto" className="text-sm cursor-pointer">{t("banking.creditConfirmPurpose.autoMatching")}</Label>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Info className="h-4 w-4 text-gray-400 shrink-0 cursor-help" />
                </TooltipTrigger>
                <TooltipContent side="top" className="max-w-[280px] text-[13px]">
                  {t("banking.creditConfirmPurpose.autoMatchingHint")}
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        </div>
        <DialogFooter className="border-t pt-4 -mx-6 px-6">
          <Button variant="outline" onClick={() => { reset(); onOpenChange(false) }}>{t("common.cancel")}</Button>
          <Button className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white" onClick={handleSave}>{t("common.save")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ── Advance Received Dialog ──────────────────────────────────────────────────
function AdvanceReceivedDialog({
  open, onOpenChange, creditAmount, currency, accountNo, date, remarks, onConfirm,
}: {
  open: boolean; onOpenChange: (v: boolean) => void
  creditAmount?: number; currency: "USD" | "KHR"
  accountNo?: string; date?: string; remarks?: string
  onConfirm: (overrides: ConfirmOverrides) => void
}) {
  const { t } = useTranslation()
  const sym = currency === "USD" ? "$" : "R"
  const dec = currency === "USD" ? 2 : 0
  const [contactId, setContactId] = useState("")
  const [contactName, setContactName] = useState("")
  const [taxId, setTaxId] = useState("")
  const [description, setDescription] = useState("")
  const [fee, setFee] = useState("")
  const [discount, setDiscount] = useState("")
  const [autoMatch, setAutoMatch] = useState(false)

  const { getRule, setRule } = useBankAutoMatchStore()

  useEffect(() => {
    if (!open || !accountNo) return
    const rule = getRule(accountNo)
    if (rule && !contactId) {
      setContactId(rule.contactId)
      setContactName(rule.contactName)
    }
  }, [open, accountNo]) // eslint-disable-line react-hooks/exhaustive-deps

  const received = useMemo(() => {
    if (creditAmount === undefined) return undefined
    const f = parseFloat(fee) || 0
    const d = parseFloat(discount) || 0
    return Math.max(0, creditAmount - f + d)
  }, [creditAmount, fee, discount])

  function reset() {
    setContactId(""); setContactName(""); setTaxId("")
    setDescription(""); setFee(""); setDiscount(""); setAutoMatch(false)
  }

  function handleSave() {
    if (!contactId) { toast.error(t("banking.creditConfirmPurpose.nameRequired")); return }
    if (autoMatch && accountNo) setRule(accountNo, { contactId, contactName })
    onConfirm({
      fromContactId: contactId,
      fromName: contactName,
      purpose: "Advance Received",
      description,
      fee: parseFloat(fee) || 0,
      discount: parseFloat(discount) || 0,
      received,
    })
    reset(); onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) reset(); onOpenChange(v) }}>
      <DialogContent className="max-w-xl">
        <DialogHeader><DialogTitle>{t("banking.creditConfirmPurpose.advanceReceived")}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <TxnHeader date={date} accountNo={accountNo} remarks={remarks} amount={creditAmount} sym={sym} dec={dec} />
          <FieldRow label={t("banking.creditConfirmPurpose.name")} required>
            <div className="flex items-center gap-3">
              <div className="flex-1 min-w-0">
                <ContactCombobox
                  value={contactId}
                  onSelect={(c) => { setContactId(c.id); setContactName(c.displayName); setTaxId(c.taxId || "") }}
                  placeholder={t("banking.creditConfirmPurpose.searchContactsName")}
                  fallbackLabel={contactName}
                />
              </div>
              <span className="text-sm text-blue-600 whitespace-nowrap shrink-0">{t("banking.creditConfirmPurpose.taxId")}: {taxId}</span>
            </div>
          </FieldRow>
          <FieldRow label={t("banking.creditConfirmPurpose.description")}>
            <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder={t("banking.creditConfirmPurpose.inputDetails")}  />
          </FieldRow>
          <div className="bg-gray-50 rounded-lg px-4 py-3 flex items-center gap-2">
            <span className="text-sm text-gray-600 whitespace-nowrap">{t("banking.creditConfirmPurpose.feePlus")}</span>
            <Input type="number" min="0" step="0.01" value={fee} onChange={(e) => setFee(e.target.value)} className="flex-1 min-w-0 bg-white text-right" placeholder="0.00" />
            <span className="text-sm text-gray-600 whitespace-nowrap">{t("banking.creditConfirmPurpose.discountPlus")}</span>
            <Input type="number" min="0" step="0.01" value={discount} onChange={(e) => setDiscount(e.target.value)} className="flex-1 min-w-0 bg-white text-right" placeholder="0.00" />
            <span className="text-sm text-gray-600 whitespace-nowrap">{t("banking.creditConfirmPurpose.received")}</span>
            <Input type="text" value={received !== undefined ? `${sym}${received.toLocaleString(undefined, { minimumFractionDigits: dec, maximumFractionDigits: dec })}` : ""} readOnly className="flex-1 min-w-0 bg-gray-100 cursor-default text-right" />
          </div>
          <div className="flex items-center gap-2">
            <Checkbox id="adv-auto" checked={autoMatch} onCheckedChange={(v) => setAutoMatch(v === true)} />
            <Label htmlFor="adv-auto" className="text-sm cursor-pointer">{t("banking.creditConfirmPurpose.autoMatching")}</Label>
            <Info className="h-4 w-4 text-gray-400 shrink-0" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => { reset(); onOpenChange(false) }}>{t("common.cancel")}</Button>
          <Button className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white" onClick={handleSave}>{t("common.save")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ── Loan Borrowing Dialog ────────────────────────────────────────────────────
function LoanBorrowingDialog({
  open, onOpenChange, currency, date, remarks, creditAmount, accountNo, onConfirm,
}: {
  open: boolean; onOpenChange: (v: boolean) => void
  currency: "USD" | "KHR"
  date?: string; remarks?: string; creditAmount?: number; accountNo?: string
  onConfirm: (overrides: ConfirmOverrides) => void
}) {
  const { t } = useTranslation()
  const sym = currency === "USD" ? "$" : "R"
  const dec = currency === "USD" ? 2 : 0
  const [loanId, setLoanId] = useState("")
  const [principal, setPrincipal] = useState("")
  const [interest, setInterest] = useState("")
  const [description, setDescription] = useState("")
  const [fee, setFee] = useState("")

  const loans = useMemo(() => mockLoans.filter((l) => l.currency === currency), [currency])
  const [showWarning, setShowWarning] = useState(false)

  function reset() { setLoanId(""); setPrincipal(""); setInterest(""); setDescription(""); setFee("") }

  function doConfirm() {
    const loan = loans.find((l) => l.id === loanId)
    onConfirm({
      purpose: "Loan Borrowing",
      description: description || `Loan from ${loan?.accountNickname || ""}`,
      loanAccountId: loanId,
      fee: parseFloat(fee) || 0,
    })
    reset(); onOpenChange(false)
  }

  function handleSave() {
    if (creditAmount !== undefined) {
      const net = (parseFloat(principal) || 0) - (parseFloat(interest) || 0) - (parseFloat(fee) || 0)
      if (Math.abs(creditAmount - net) > 0.005) { setShowWarning(true); return }
    }
    doConfirm()
  }

  return (
    <>
      <Dialog open={open} onOpenChange={(v) => { if (!v) reset(); onOpenChange(v) }}>
        <DialogContent className="max-w-xl">
          <DialogHeader><DialogTitle>{t("banking.creditConfirmPurpose.loanBorrowing")}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <TxnHeader date={date} accountNo={accountNo} remarks={remarks} amount={creditAmount} sym={sym} dec={dec} />
            <FieldRow label={t("banking.creditConfirmPurpose.loanAccount")}>
              <Select value={loanId} onValueChange={setLoanId}>
                <SelectTrigger ><SelectValue placeholder={t("banking.creditConfirmPurpose.pleaseSelect")} /></SelectTrigger>
                <SelectContent>
                  {loans.length === 0
                    ? <SelectItem value="_none" disabled>{t("banking.creditConfirmPurpose.noLoanAccounts", { currency })}</SelectItem>
                    : loans.map((l) => (
                      <SelectItem key={l.id} value={l.id}>
                        {l.accountNickname || l.accountNo} — {sym}{l.loanBalance.toLocaleString()}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </FieldRow>
            <FieldRow label={t("banking.creditConfirmPurpose.loanPrincipal")}><AmountInput value={principal} onChange={setPrincipal} sym={sym} /></FieldRow>
            <FieldRow label={t("banking.creditConfirmPurpose.interest")}><AmountInput value={interest} onChange={setInterest} sym={sym} /></FieldRow>
            <FieldRow label={t("banking.creditConfirmPurpose.description")}>
              <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder={t("banking.creditConfirmPurpose.enterDescription")}  />
            </FieldRow>
            <FieldRow label={t("banking.creditConfirmPurpose.fee")}><AmountInput value={fee} onChange={setFee} sym={sym} /></FieldRow>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { reset(); onOpenChange(false) }}>{t("common.cancel")}</Button>
            <Button className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white" onClick={handleSave}>{t("common.save")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showWarning} onOpenChange={setShowWarning}>
        <DialogContent className="max-w-sm text-center">
          <div className="flex flex-col items-center gap-3 py-2">
            <div className="w-14 h-14 rounded-full bg-yellow-400 flex items-center justify-center">
              <span className="text-white text-2xl font-bold">!</span>
            </div>
            <DialogTitle className="text-lg font-semibold">{t("banking.creditConfirmPurpose.warning")}</DialogTitle>
            <p className="text-sm text-gray-600 leading-relaxed">
              {t("banking.creditConfirmPurpose.loanCreditWarning")}
            </p>
          </div>
          <DialogFooter className="justify-end">
            <Button className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white" onClick={() => { setShowWarning(false); doConfirm() }}>{t("banking.creditConfirmPurpose.ok")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

// ── Deposit Matured Dialog ───────────────────────────────────────────────────
function DepositMaturedDialog({
  open, onOpenChange, currency, date, remarks, creditAmount, accountNo, onConfirm,
}: {
  open: boolean; onOpenChange: (v: boolean) => void
  currency: "USD" | "KHR"
  date?: string; remarks?: string; creditAmount?: number; accountNo?: string
  onConfirm: (overrides: ConfirmOverrides) => void
}) {
  const { t } = useTranslation()
  const sym = currency === "USD" ? "$" : "R"
  const dec = currency === "USD" ? 2 : 0
  const [depositId, setDepositId] = useState("")
  const [maturityAmount, setMaturityAmount] = useState("")
  const [interest, setInterest] = useState("")
  const [description, setDescription] = useState("")
  const [fee, setFee] = useState("")

  const deposits = useMemo(() => mockTimeDeposits.filter((d) => d.currency === currency), [currency])

  function reset() { setDepositId(""); setMaturityAmount(""); setInterest(""); setDescription(""); setFee("") }

  function handleSave() {
    if (!depositId) { toast.error(t("banking.creditConfirmPurpose.depositAccountRequired")); return }
    const dep = deposits.find((d) => d.id === depositId)
    onConfirm({
      purpose: "Deposit Matured",
      description: description || `Deposit matured: ${dep?.accountNickname || ""}`,
      depositAccountId: depositId,
      fee: parseFloat(fee) || 0,
    })
    reset(); onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) reset(); onOpenChange(v) }}>
      <DialogContent className="max-w-xl">
        <DialogHeader><DialogTitle>{t("banking.creditConfirmPurpose.depositMatured")}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <TxnHeader date={date} accountNo={accountNo} remarks={remarks} amount={creditAmount} sym={sym} dec={dec} />
          <FieldRow label={t("banking.creditConfirmPurpose.depositAccount")} required>
            <Select value={depositId} onValueChange={setDepositId}>
              <SelectTrigger ><SelectValue placeholder={t("banking.creditConfirmPurpose.pleaseSelect")} /></SelectTrigger>
              <SelectContent>
                {deposits.length === 0
                  ? <SelectItem value="_none" disabled>{t("banking.creditConfirmPurpose.noDepositAccounts", { currency })}</SelectItem>
                  : deposits.map((d) => (
                    <SelectItem key={d.id} value={d.id}>
                      {d.accountNickname || d.accountNo} — {sym}{d.balance.toLocaleString()}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </FieldRow>
          <FieldRow label={t("banking.creditConfirmPurpose.maturityAmount")}><AmountInput value={maturityAmount} onChange={setMaturityAmount} sym={sym} /></FieldRow>
          <FieldRow label={t("banking.creditConfirmPurpose.interest")}><AmountInput value={interest} onChange={setInterest} sym={sym} /></FieldRow>
          <FieldRow label={t("banking.creditConfirmPurpose.description")}>
            <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder={t("banking.creditConfirmPurpose.enterDescription")}  />
          </FieldRow>
          <FieldRow label={t("banking.creditConfirmPurpose.fee")}><AmountInput value={fee} onChange={setFee} sym={sym} /></FieldRow>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => { reset(); onOpenChange(false) }}>{t("common.cancel")}</Button>
          <Button className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white" onClick={handleSave}>{t("common.save")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ── Interest Earnings Dialog ─────────────────────────────────────────────────
function InterestEarningsDialog({
  open, onOpenChange, date, remarks, creditAmount, currency, accountNo, onConfirm,
}: {
  open: boolean; onOpenChange: (v: boolean) => void
  date?: string; remarks?: string; creditAmount?: number; currency?: "USD" | "KHR"; accountNo?: string
  onConfirm: (overrides: ConfirmOverrides) => void
}) {
  const { t } = useTranslation()
  const sym = currency === "USD" ? "$" : "R"
  const dec = currency === "USD" ? 2 : 0
  const [description, setDescription] = useState("")

  function reset() { setDescription("") }

  function handleSave() {
    onConfirm({ purpose: "Interest Earnings", description })
    reset(); onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) reset(); onOpenChange(v) }}>
      <DialogContent className="max-w-xl">
        <DialogHeader><DialogTitle>{t("banking.creditConfirmPurpose.interestEarnings")}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <TxnHeader date={date} accountNo={accountNo} remarks={remarks} amount={creditAmount} sym={sym} dec={dec} />
          <FieldRow label={t("banking.creditConfirmPurpose.description")}>
            <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder={t("banking.creditConfirmPurpose.enterDescription")}  />
          </FieldRow>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => { reset(); onOpenChange(false) }}>{t("common.cancel")}</Button>
          <Button className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white" onClick={handleSave}>{t("common.save")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ── Transfer between My Accounts Dialog ─────────────────────────────────────
function TransferBetweenAccountsDialog({
  open, onOpenChange, creditAmount, currency, currentAccountNo, date, remarks, onConfirm,
}: {
  open: boolean; onOpenChange: (v: boolean) => void
  creditAmount?: number; currency: "USD" | "KHR"
  currentAccountNo?: string
  date?: string; remarks?: string
  onConfirm: (overrides: ConfirmOverrides) => void
}) {
  const { t } = useTranslation()
  const sym = currency === "USD" ? "$" : "R"
  const dec = currency === "USD" ? 2 : 0
  const [bankFilter, setBankFilter] = useState("all")
  const [showEqual, setShowEqual] = useState(false)
  const [selectedTxnId, setSelectedTxnId] = useState<string | null>(null)
  const [description, setDescription] = useState("")
  const [fee, setFee] = useState("")

  const debitTxns = useMemo(() => {
    let list = mockBankTransactions.filter((t) => {
      if (t.currency !== currency) return false
      if (t.withdrawal <= 0) return false
      if (currentAccountNo && t.accountNo === currentAccountNo) return false
      return true
    })
    if (bankFilter !== "all") list = list.filter((t) => t.bank === bankFilter)
    if (showEqual && creditAmount !== undefined) list = list.filter((t) => t.withdrawal === creditAmount)
    return list
  }, [currency, currentAccountNo, bankFilter, showEqual, creditAmount])

  const banks = useMemo(() =>
    Array.from(new Set(mockBankTransactions.filter((t) => t.currency === currency && t.withdrawal > 0).map((t) => t.bank))).sort(),
    [currency]
  )

  function reset() { setBankFilter("all"); setShowEqual(false); setSelectedTxnId(null); setDescription(""); setFee("") }

  function handleSave() {
    if (!selectedTxnId) { toast.error(t("banking.creditConfirmPurpose.selectMatchingDebit")); return }
    const txn = debitTxns.find((t) => t.id === selectedTxnId)
    onConfirm({
      purpose: "Transfer between My Accounts",
      fromName: txn ? `${txn.bank} ${txn.accountNo}` : "",
      description: description || `Transfer from ${txn?.accountNickname || txn?.accountNo || ""}`,
      fee: parseFloat(fee) || 0,
    })
    reset(); onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) reset(); onOpenChange(v) }}>
      <DialogContent className="max-w-2xl">
        <DialogHeader><DialogTitle>{t("banking.creditConfirmPurpose.transferBetweenAccounts")}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <TxnHeader date={date} accountNo={currentAccountNo} remarks={remarks} amount={creditAmount} sym={sym} dec={dec} />
          <div className="flex items-center gap-2">
            <Select value={bankFilter} onValueChange={setBankFilter}>
              <SelectTrigger className="w-32"><SelectValue placeholder={t("banking.creditConfirmPurpose.allBanks")} /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("banking.creditConfirmPurpose.allBanks")}</SelectItem>
                {banks.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}
              </SelectContent>
            </Select>
            <div className="flex items-center gap-1.5 ml-auto">
              <Checkbox id="show-equal" checked={showEqual} onCheckedChange={(v) => setShowEqual(v === true)} />
              <Label htmlFor="show-equal" className="text-xs cursor-pointer">
                {t("banking.creditConfirmPurpose.showEqualAmounts")}{creditAmount !== undefined ? ` (${sym}${creditAmount.toLocaleString(undefined, { minimumFractionDigits: dec })})` : ""}
              </Label>
            </div>
          </div>
          <div className="border rounded max-h-[260px] overflow-y-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50 text-xs">
                  <TableHead className="w-8"></TableHead>
                  <TableHead>{t("banking.creditConfirmPurpose.date")}</TableHead>
                  <TableHead>{t("banking.creditConfirmPurpose.account")}</TableHead>
                  <TableHead className="text-right">{t("banking.creditConfirmPurpose.withdrawal")}</TableHead>
                  <TableHead>{t("banking.creditConfirmPurpose.remarks")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {debitTxns.length === 0 ? (
                  <TableRow><TableCell colSpan={5} className="text-center text-gray-400 text-xs"><div className="flex items-center justify-center h-[200px]">{t("banking.creditConfirmPurpose.noMatchingDebit")}</div></TableCell></TableRow>
                ) : debitTxns.map((t2) => {
                  const isSelected = selectedTxnId === t2.id
                  return (
                    <TableRow
                      key={t2.id}
                      className={cn("cursor-pointer text-xs", isSelected && "bg-blue-50")}
                      onClick={() => setSelectedTxnId(isSelected ? null : t2.id)}
                    >
                      <TableCell><Checkbox checked={isSelected} onCheckedChange={() => setSelectedTxnId(isSelected ? null : t2.id)} /></TableCell>
                      <TableCell>{t2.date}</TableCell>
                      <TableCell>{t2.bank} {t2.accountNickname || t2.accountNo}</TableCell>
                      <TableCell className="text-right font-medium">
                        {sym}{t2.withdrawal.toLocaleString(undefined, { minimumFractionDigits: dec })}
                      </TableCell>
                      <TableCell className="max-w-[160px] truncate text-gray-500" title={t2.remarks}>{t2.remarks}</TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
          <FieldRow label={t("banking.creditConfirmPurpose.description")}>
            <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder={t("banking.creditConfirmPurpose.enterDescription")}  />
          </FieldRow>
          <FieldRow label={t("banking.creditConfirmPurpose.fee")}><AmountInput value={fee} onChange={setFee} sym={sym} /></FieldRow>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => { reset(); onOpenChange(false) }}>{t("common.cancel")}</Button>
          <Button className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white" onClick={handleSave}>{t("common.save")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ── Deposit from Cash Book Dialog ────────────────────────────────────────────
function DepositFromCashBookDialog({
  open, onOpenChange, date, remarks, creditAmount, currency, accountNo, onConfirm,
}: {
  open: boolean; onOpenChange: (v: boolean) => void
  date?: string; remarks?: string; creditAmount?: number; currency?: "USD" | "KHR"; accountNo?: string
  onConfirm: (overrides: ConfirmOverrides) => void
}) {
  const { t } = useTranslation()
  const sym = currency === "USD" ? "$" : "R"
  const dec = currency === "USD" ? 2 : 0
  const [description, setDescription] = useState("")

  function reset() { setDescription("") }

  function handleSave() {
    onConfirm({ purpose: "Deposit from Cash Book", description })
    reset(); onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) reset(); onOpenChange(v) }}>
      <DialogContent className="max-w-xl">
        <DialogHeader><DialogTitle>{t("banking.creditConfirmPurpose.depositFromCashBook")}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <TxnHeader date={date} accountNo={accountNo} remarks={remarks} amount={creditAmount} sym={sym} dec={dec} />
          <FieldRow label={t("banking.creditConfirmPurpose.description")}>
            <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder={t("banking.creditConfirmPurpose.enterDescription")}  />
          </FieldRow>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => { reset(); onOpenChange(false) }}>{t("common.cancel")}</Button>
          <Button className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white" onClick={handleSave}>{t("common.save")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ── Repaid from Cash Advances Dialog ────────────────────────────────────────
function RepaidFromCashAdvancesDialog({
  open, onOpenChange, currency, date, remarks, creditAmount, accountNo, onConfirm,
}: {
  open: boolean; onOpenChange: (v: boolean) => void
  currency: "USD" | "KHR"
  date?: string; remarks?: string; creditAmount?: number; accountNo?: string
  onConfirm: (overrides: ConfirmOverrides) => void
}) {
  const { t } = useTranslation()
  const sym = currency === "USD" ? "$" : "R"
  const dec = currency === "USD" ? 2 : 0
  const [ledgerId, setLedgerId] = useState("")
  const ledgers = useMemo(() => mockCashAdvances.filter((l) => l.currency === currency && l.isActive), [currency])

  function reset() { setLedgerId("") }

  function handleSave() {
    if (!ledgerId) { toast.error(t("banking.creditConfirmPurpose.cashAdvancesLedgerRequired")); return }
    const ledger = ledgers.find((l) => l.id === ledgerId)
    onConfirm({
      purpose: "Repaid from Cash Advances",
      description: `Repaid from ${ledger?.name || ""}`,
      cashAdvanceLedgerId: ledgerId,
    })
    reset(); onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) reset(); onOpenChange(v) }}>
      <DialogContent className="max-w-xl">
        <DialogHeader><DialogTitle>{t("banking.creditConfirmPurpose.repaidFromCashAdvances")}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <TxnHeader date={date} accountNo={accountNo} remarks={remarks} amount={creditAmount} sym={sym} dec={dec} />
          <FieldRow label={t("banking.creditConfirmPurpose.cashAdvancesLedger")} required>
            <Select value={ledgerId} onValueChange={setLedgerId}>
              <SelectTrigger ><SelectValue placeholder={t("banking.creditConfirmPurpose.pleaseSelect")} /></SelectTrigger>
              <SelectContent>
                {ledgers.length === 0
                  ? <SelectItem value="_none" disabled>{t("banking.creditConfirmPurpose.noActiveLedgers", { currency })}</SelectItem>
                  : ledgers.map((l) => (
                    <SelectItem key={l.id} value={l.id}>
                      {l.name} — {sym}{Math.abs(l.balance).toLocaleString()} {t("banking.creditConfirmPurpose.balance")}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </FieldRow>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => { reset(); onOpenChange(false) }}>{t("common.cancel")}</Button>
          <Button className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white" onClick={handleSave}>{t("common.save")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ── Other Transactions Dialog ────────────────────────────────────────────────
function OtherTransactionsDialog({
  open, onOpenChange, date, remarks, creditAmount, currency, accountNo, onConfirm,
}: {
  open: boolean; onOpenChange: (v: boolean) => void
  date?: string; remarks?: string; creditAmount?: number; currency?: "USD" | "KHR"; accountNo?: string
  onConfirm: (overrides: ConfirmOverrides) => void
}) {
  const { t } = useTranslation()
  const [purposeId, setPurposeId] = useState("")
  const [description, setDescription] = useState("")
  const [contactId, setContactId] = useState("")
  const [contactName, setContactName] = useState("")
  const [autoMatch, setAutoMatch] = useState(false)

  const sym = currency === "USD" ? "$" : "R"
  const dec = currency === "USD" ? 2 : 0
  const creditPurposes = useActivePurposesByDirection("credit")

  function reset() { setPurposeId(""); setDescription(""); setContactId(""); setContactName(""); setAutoMatch(false) }

  function handleSave() {
    if (!purposeId) { toast.error(t("banking.creditConfirmPurpose.purposeAccountRequired")); return }
    const purposeItem = creditPurposes.find((p) => p.id === purposeId)
    onConfirm({
      purpose: purposeItem?.name || purposeId,
      description,
      fromContactId: contactId || undefined,
      fromName: contactName || undefined,
    })
    reset(); onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) reset(); onOpenChange(v) }}>
      <DialogContent className="max-w-xl">
        <DialogHeader><DialogTitle>{t("banking.creditConfirmPurpose.otherTransactions")}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <TxnHeader date={date} accountNo={accountNo} remarks={remarks} amount={creditAmount} sym={sym} dec={dec} />
          <FieldRow label={t("banking.creditConfirmPurpose.purposeAccount")} required>
            <Select value={purposeId} onValueChange={setPurposeId}>
              <SelectTrigger ><SelectValue placeholder={t("banking.creditConfirmPurpose.pleaseSelect")} /></SelectTrigger>
              <SelectContent>
                {creditPurposes.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </FieldRow>
          <FieldRow label={t("banking.creditConfirmPurpose.description")}>
            <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder={t("banking.creditConfirmPurpose.enterDescription")}  />
          </FieldRow>
          <FieldRow label={t("banking.creditConfirmPurpose.from")}>
            <ContactCombobox
              value={contactId}
              onSelect={(c) => { setContactId(c.id); setContactName(c.displayName) }}
              placeholder={t("banking.creditConfirmPurpose.searchContactsName")}
              fallbackLabel={contactName}
            />
          </FieldRow>
          <div className="flex items-center gap-2">
            <Checkbox id="other-auto" checked={autoMatch} onCheckedChange={(v) => setAutoMatch(v === true)} />
            <Label htmlFor="other-auto" className="text-sm cursor-pointer">{t("banking.creditConfirmPurpose.autoMatchingNoSpace")}</Label>
            <Info className="h-4 w-4 text-gray-400 shrink-0" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => { reset(); onOpenChange(false) }}>{t("common.cancel")}</Button>
          <Button className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white" onClick={handleSave}>{t("common.save")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ── Shared dialogs orchestrator ──────────────────────────────────────────────
interface PurposeDialogsProps {
  activePurpose: PurposeType | null
  onClose: () => void
  currency: "USD" | "KHR"
  creditAmount?: number
  accountNo?: string
  date?: string
  remarks?: string
  onConfirm: (overrides: ConfirmOverrides) => void
}

function CreditPurposeDialogs({ activePurpose, onClose, currency, creditAmount, accountNo, date, remarks, onConfirm }: PurposeDialogsProps) {
  const close = (v: boolean) => { if (!v) onClose() }
  return (
    <>
      <ArReceivedDialog open={activePurpose === "ar-received"} onOpenChange={close} creditAmount={creditAmount} currency={currency} accountNo={accountNo} date={date} remarks={remarks} onConfirm={onConfirm} />
      <AdvanceReceivedDialog open={activePurpose === "advance-received"} onOpenChange={close} creditAmount={creditAmount} currency={currency} accountNo={accountNo} date={date} remarks={remarks} onConfirm={onConfirm} />
      <LoanBorrowingDialog open={activePurpose === "loan-borrowing"} onOpenChange={close} currency={currency} date={date} remarks={remarks} creditAmount={creditAmount} accountNo={accountNo} onConfirm={onConfirm} />
      <DepositMaturedDialog open={activePurpose === "deposit-matured"} onOpenChange={close} currency={currency} date={date} remarks={remarks} creditAmount={creditAmount} accountNo={accountNo} onConfirm={onConfirm} />
      <InterestEarningsDialog open={activePurpose === "interest-earnings"} onOpenChange={close} date={date} remarks={remarks} creditAmount={creditAmount} currency={currency} accountNo={accountNo} onConfirm={onConfirm} />
      <TransferBetweenAccountsDialog open={activePurpose === "transfer-between-accounts"} onOpenChange={close} creditAmount={creditAmount} currency={currency} currentAccountNo={accountNo} date={date} remarks={remarks} onConfirm={onConfirm} />
      <DepositFromCashBookDialog open={activePurpose === "deposit-from-cashbook"} onOpenChange={close} date={date} remarks={remarks} creditAmount={creditAmount} currency={currency} accountNo={accountNo} onConfirm={onConfirm} />
      <RepaidFromCashAdvancesDialog open={activePurpose === "repaid-from-cash-advances"} onOpenChange={close} currency={currency} date={date} remarks={remarks} creditAmount={creditAmount} accountNo={accountNo} onConfirm={onConfirm} />
      <OtherTransactionsDialog open={activePurpose === "other-transactions"} onOpenChange={close} date={date} remarks={remarks} creditAmount={creditAmount} currency={currency} accountNo={accountNo} onConfirm={onConfirm} />
    </>
  )
}

// ── Single-row confirm flow (Popover trigger) ────────────────────────────────
interface ConfirmPurposeFlowProps {
  creditAmount: number
  currency: "USD" | "KHR"
  accountNo: string
  date?: string
  remarks?: string
  onConfirm: (overrides: ConfirmOverrides) => void
}

export function ConfirmPurposeFlow({ creditAmount, currency, accountNo, date, remarks, onConfirm }: ConfirmPurposeFlowProps) {
  const { t } = useTranslation()
  const [panelOpen, setPanelOpen] = useState(false)
  const [activePurpose, setActivePurpose] = useState<PurposeType | null>(null)

  function selectPurpose(p: PurposeType) {
    setPanelOpen(false)
    setActivePurpose(p)
  }

  return (
    <>
      <Popover open={panelOpen} onOpenChange={setPanelOpen}>
        <PopoverTrigger asChild>
          <Button size="sm" variant="outline" className="h-[30px] text-xs">{t("common.confirm")}</Button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-72 p-0">
          <PurposeGroupsList onSelect={(p) => selectPurpose(p as PurposeType)} />
        </PopoverContent>
      </Popover>

      <CreditPurposeDialogs
        activePurpose={activePurpose}
        onClose={() => setActivePurpose(null)}
        currency={currency}
        creditAmount={creditAmount}
        accountNo={accountNo}
        date={date}
        remarks={remarks}
        onConfirm={(overrides) => { onConfirm(overrides); setActivePurpose(null) }}
      />
    </>
  )
}

// ── Bulk confirm flow (flat form dialog) ────────────────────────────────────
const ALL_CREDIT_PURPOSES = PURPOSE_GROUPS.flatMap((g) => g.items)

interface BulkConfirmPurposeFlowProps {
  open: boolean
  onOpenChange: (v: boolean) => void
  currency: "USD" | "KHR"
  onConfirm: (overrides: ConfirmOverrides) => void
}

export function BulkConfirmPurposeFlow({ open, onOpenChange, onConfirm }: BulkConfirmPurposeFlowProps) {
  const { t } = useTranslation()
  const [contactId, setContactId] = useState("")
  const [contactName, setContactName] = useState("")
  const [purpose, setPurpose] = useState("")
  const [projectSite, setProjectSite] = useState("")
  const [description, setDescription] = useState("")

  function reset() {
    setContactId(""); setContactName(""); setPurpose(""); setProjectSite(""); setDescription("")
  }

  function handleSave() {
    if (!purpose) { toast.error(t("banking.creditConfirmPurpose.purposeRequired")); return }
    onConfirm({
      fromContactId: contactId || undefined,
      fromName: contactName || undefined,
      purpose,
      projectSite: projectSite || undefined,
      description: description || undefined,
    })
    reset(); onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) reset(); onOpenChange(v) }}>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>{t("banking.creditConfirmPurpose.bulkCreditConfirmation")}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <BulkFieldRow label={t("banking.creditConfirmPurpose.from")}>
            <ContactCombobox
              value={contactId}
              onSelect={(c) => { setContactId(c.id); setContactName(c.displayName) }}
              placeholder={t("banking.creditConfirmPurpose.searchContactName")}
              fallbackLabel={contactName}
            />
          </BulkFieldRow>
          <BulkFieldRow label={t("banking.creditConfirmPurpose.purpose")} required>
            <Select value={purpose} onValueChange={setPurpose}>
              <SelectTrigger ><SelectValue placeholder={t("banking.creditConfirmPurpose.pleaseSelect")} /></SelectTrigger>
              <SelectContent>
                {ALL_CREDIT_PURPOSES.map((p) => (
                  <SelectItem key={p.key} value={p.label}>
                    {ITEM_LABEL_KEYS[p.key] ? t(`banking.creditConfirmPurpose.${ITEM_LABEL_KEYS[p.key]}` as TranslationKey) : p.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </BulkFieldRow>
          <BulkFieldRow label={t("banking.creditConfirmPurpose.projectSite")}>
            <Select value={projectSite} onValueChange={setProjectSite}>
              <SelectTrigger ><SelectValue placeholder={t("banking.creditConfirmPurpose.pleaseSelect")} /></SelectTrigger>
              <SelectContent>
                {mockProjects.map((p) => (
                  <SelectItem key={p.id} value={p.name}>{p.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </BulkFieldRow>
          <BulkFieldRow label={t("banking.creditConfirmPurpose.description")}>
            <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder={t("banking.creditConfirmPurpose.inputDetailsNoDot")}  />
          </BulkFieldRow>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => { reset(); onOpenChange(false) }}>{t("common.cancel")}</Button>
          <Button className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white" onClick={handleSave}>{t("common.save")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
