"use client"

import { useEffect, useState } from "react"
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Check, ChevronsUpDown } from "lucide-react"
import { cn } from "@/lib/utils"
import { format } from "date-fns"
import { toast } from "sonner"
import { mockUSDAccounts, mockKHRAccounts, type BankAccount } from "@/lib/mockData/bankAccounts.mock"
import { mockTimeDeposits, type TimeDeposit } from "@/lib/mockData/timeDeposits.mock"
import { mockLoans, type Loan } from "@/lib/mockData/loans.mock"

const BANK_OPTIONS = [
  "ABA Bank",
  "ACLEDA Bank",
  "Canadia Bank",
  "Sacombank",
  "PPCB",
  "Sathapana Bank",
  "FTBC",
  "Maybank",
  "ANZ Royal Bank",
  "Wing Bank",
  "Prince Bank",
  "Chip Mong Bank",
  "CPBank",
  "SBI LY HOUR Bank",
  "Bred Bank",
  "Booyoung Khmer Bank",
  "Amret",
  "Hattha Bank",
]

type AccountTypeKey =
  | "Current (USD)" | "Current (KHR)"
  | "Savings (USD)" | "Savings (KHR)"
  | "Time Deposits" | "Loan"

const ACCOUNT_TYPE_OPTIONS: AccountTypeKey[] = [
  "Time Deposits", "Loan",
  "Current (KHR)", "Current (USD)",
  "Savings (KHR)", "Savings (USD)",
]

interface NewBankAccountModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Optional initial Account Type (e.g. "Time Deposits" when called from TD list) */
  initialType?: AccountTypeKey
  onSaved?: () => void
}

export function NewBankAccountModal({ open, onOpenChange, initialType, onSaved }: NewBankAccountModalProps) {
  const [accountType, setAccountType] = useState<AccountTypeKey>(initialType ?? "Time Deposits")
  const [bank, setBank] = useState("")
  const [bankOpen, setBankOpen] = useState(false)
  const [accountNo, setAccountNo] = useState("")
  const [accountNickname, setAccountNickname] = useState("")
  const [currency, setCurrency] = useState<"USD" | "KHR">("KHR")
  const [balance, setBalance] = useState("")

  // Time Deposit fields
  const [depositTitle, setDepositTitle] = useState("")
  const [tdCategory, setTdCategory] = useState<"Fixed Deposit" | "Installment Deposit">("Fixed Deposit")
  const today = format(new Date(), "yyyy-MM-dd")
  const oneYearLater = format(new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), "yyyy-MM-dd")
  const [openingDate, setOpeningDate] = useState(today)
  const [maturityDate, setMaturityDate] = useState(oneYearLater)
  const [subscriptionAmount, setSubscriptionAmount] = useState("")
  const [monthlyPayment, setMonthlyPayment] = useState("")
  const [interestRate, setInterestRate] = useState("")

  // Loan fields
  const [loanTitle, setLoanTitle] = useState("")
  const [loanCategory, setLoanCategory] = useState<"General" | "Lines of Credit">("General")
  const [loanCommitment, setLoanCommitment] = useState("")

  useEffect(() => {
    if (!open) return
    const resolvedType = initialType ?? "Time Deposits"
    setAccountType(resolvedType)
    if (resolvedType.includes("USD")) setCurrency("USD")
    else setCurrency("KHR")
    setBank("")
    setBankOpen(false)
    setAccountNo("")
    setAccountNickname("")
    setBalance("")
    setDepositTitle("")
    setTdCategory("Fixed Deposit")
    setOpeningDate(today)
    setMaturityDate(oneYearLater)
    setSubscriptionAmount("")
    setMonthlyPayment("")
    setInterestRate("")
    setLoanTitle("")
    setLoanCategory("General")
    setLoanCommitment("")
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialType])

  function handleTypeChange(t: AccountTypeKey) {
    setAccountType(t)
    if (t.includes("USD")) setCurrency("USD")
    else if (t.includes("KHR")) setCurrency("KHR")
    else setCurrency("KHR") // reset to default for Time Deposits / Loan
  }

  const isCurrentOrSavings =
    accountType.startsWith("Current") || accountType.startsWith("Savings")
  const isTimeDeposit = accountType === "Time Deposits"
  const isLoan = accountType === "Loan"
  const showAccountCategory = isTimeDeposit || isLoan
  const showDates = isTimeDeposit || isLoan
  const lockedCurrency = isCurrentOrSavings // currency derived from type

  function handleSave() {
    if (!bank.trim()) { toast.error("Bank is required"); return }
    if (!accountNo.trim()) { toast.error("Account No. is required"); return }
    if (!balance.trim()) { toast.error("Balance is required"); return }
    const balanceNum = parseFloat(balance)
    if (Number.isNaN(balanceNum)) { toast.error("Balance must be a number"); return }

    const id = `acc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`

    if (isTimeDeposit) {
      const subAmount = parseFloat(subscriptionAmount || "0")
      const monthly = parseFloat(monthlyPayment || "0")
      const rate = parseFloat(interestRate || "0")
      const newTd: TimeDeposit = {
        id, bank, accountNo, accountNickname,
        depositTitle, accountCategory: tdCategory,
        openingDate: format(new Date(openingDate), "dd-MM-yyyy"),
        maturityDate: format(new Date(maturityDate), "dd-MM-yyyy"),
        currency,
        subscriptionAmount: subAmount,
        installmentAmount: 0,
        balance: balanceNum,
        monthlyPayment: monthly,
        interestRate: rate,
      }
      mockTimeDeposits.unshift(newTd)
      toast.success("Time Deposit added")
    } else if (isLoan) {
      const commit = parseFloat(loanCommitment || "0")
      const rate = parseFloat(interestRate || "0")
      const newLoan: Loan = {
        id, bank, accountNo, accountNickname,
        loanTitle, accountCategory: loanCategory,
        openingDate: format(new Date(openingDate), "dd-MM-yyyy"),
        maturityDate: format(new Date(maturityDate), "dd-MM-yyyy"),
        currency,
        loanCommitment: commit,
        loanBalance: balanceNum,
        interestRate: rate,
      }
      mockLoans.unshift(newLoan)
      toast.success("Loan added")
    } else if (isCurrentOrSavings) {
      const newBank: BankAccount = {
        id, bank, accountNo, accountNickname,
        accountType,
        balance: balanceNum,
        availableBalance: balanceNum,
        currency,
        inputType: "manual",
        lastUpdate: "",
        syncResult: null,
        isActive: true,
      }
      if (currency === "USD") mockUSDAccounts.unshift(newBank)
      else mockKHRAccounts.unshift(newBank)
      toast.success(`${accountType} account added`)
    }

    onSaved?.()
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>New Account (Manual)</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <FormRow label="Account Type" required>
            <Select value={accountType} onValueChange={(v) => handleTypeChange(v as AccountTypeKey)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {ACCOUNT_TYPE_OPTIONS.map(t => (
                  <SelectItem key={t} value={t}>{t}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormRow>

          <FormRow label="Bank" required>
            <Popover open={bankOpen} onOpenChange={setBankOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  className="flex h-[30px] w-full items-center justify-between rounded-[5px] border border-[#ECEFF1] bg-background pl-[10px] pr-[8px] text-[14px] ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                >
                  <span className={bank ? "text-foreground" : "text-muted-foreground"}>
                    {bank || "Select"}
                  </span>
                  <ChevronsUpDown className="h-4 w-4 text-gray-400 shrink-0" />
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
                <Command>
                  <CommandInput placeholder="Search or type bank name..." onValueChange={(v) => setBank(v)} />
                  <CommandList>
                    <CommandEmpty>
                      <span className="text-sm text-muted-foreground px-2">
                        Press Enter or select to use &quot;{bank}&quot;
                      </span>
                    </CommandEmpty>
                    <CommandGroup>
                      {BANK_OPTIONS.map((b) => (
                        <CommandItem
                          key={b}
                          value={b}
                          onSelect={() => { setBank(b); setBankOpen(false) }}
                        >
                          <Check className={cn("mr-2 h-4 w-4", bank === b ? "opacity-100" : "opacity-0")} />
                          {b}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          </FormRow>

          <FormRow label="Account No." required>
            <Input value={accountNo} onChange={(e) => setAccountNo(e.target.value)} />
          </FormRow>

          {isTimeDeposit && (
            <FormRow label="Deposit Title">
              <Input value={depositTitle} onChange={(e) => setDepositTitle(e.target.value)} />
            </FormRow>
          )}

          {isLoan && (
            <FormRow label="Loan Title">
              <Input value={loanTitle} onChange={(e) => setLoanTitle(e.target.value)} />
            </FormRow>
          )}

          {showAccountCategory && (
            <FormRow label="Account Category" required>
              {isTimeDeposit ? (
                <RadioGroup value={tdCategory} onValueChange={(v) => setTdCategory(v as typeof tdCategory)} className="flex gap-4">
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="Fixed Deposit" id="td-fd" />
                    <Label htmlFor="td-fd" className="text-sm">Fixed Deposit</Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="Installment Deposit" id="td-id" />
                    <Label htmlFor="td-id" className="text-sm">Installment Deposit</Label>
                  </div>
                </RadioGroup>
              ) : (
                <RadioGroup value={loanCategory} onValueChange={(v) => setLoanCategory(v as typeof loanCategory)} className="flex gap-4">
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="General" id="ln-g" />
                    <Label htmlFor="ln-g" className="text-sm">General</Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="Lines of Credit" id="ln-loc" />
                    <Label htmlFor="ln-loc" className="text-sm">Lines of Credit</Label>
                  </div>
                </RadioGroup>
              )}
            </FormRow>
          )}

          {showDates && (
            <FormRow label="Opening/Maturity Date" required>
              <div className="flex items-center gap-2">
                <Input type="date" value={openingDate} onChange={(e) => setOpeningDate(e.target.value)} className="flex-1" />
                <span className="text-gray-400">~</span>
                <Input type="date" value={maturityDate} onChange={(e) => setMaturityDate(e.target.value)} className="flex-1" />
              </div>
            </FormRow>
          )}

          <FormRow label="Currency" required>
            <RadioGroup
              value={currency}
              onValueChange={(v) => setCurrency(v as "USD" | "KHR")}
              className="flex gap-4"
              disabled={lockedCurrency}
            >
              <div className="flex items-center gap-2">
                <RadioGroupItem value="KHR" id="cur-k" disabled={lockedCurrency} />
                <Label htmlFor="cur-k" className="text-sm">KHR</Label>
              </div>
              <div className="flex items-center gap-2">
                <RadioGroupItem value="USD" id="cur-u" disabled={lockedCurrency} />
                <Label htmlFor="cur-u" className="text-sm">USD</Label>
              </div>
            </RadioGroup>
            {lockedCurrency && (
              <p className="text-[11px] text-gray-400 mt-1">Currency is set by Account Type.</p>
            )}
          </FormRow>

          {isTimeDeposit && (
            <FormRow label="Subscription Amount" required>
              <Input type="number" step="0.01" value={subscriptionAmount} onChange={(e) => setSubscriptionAmount(e.target.value)} />
            </FormRow>
          )}

          {isLoan && (
            <FormRow label="Loan Commitment">
              <Input type="number" step="0.01" value={loanCommitment} onChange={(e) => setLoanCommitment(e.target.value)} />
            </FormRow>
          )}

          <FormRow label={isLoan ? "Loan Balance" : "Balance"} required>
            <Input type="number" step="0.01" value={balance} onChange={(e) => setBalance(e.target.value)} />
          </FormRow>

          {isTimeDeposit && (
            <FormRow label="Monthly Payment">
              <Input type="number" step="0.01" value={monthlyPayment} onChange={(e) => setMonthlyPayment(e.target.value)} />
            </FormRow>
          )}

          {(isTimeDeposit || isLoan) && (
            <FormRow label="Interest Rate">
              <div className="relative">
                <Input type="number" step="0.01" value={interestRate} onChange={(e) => setInterestRate(e.target.value)} className="pr-8" />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-gray-500 pointer-events-none">%</span>
              </div>
            </FormRow>
          )}

          <FormRow label="Account Nickname">
            <Input value={accountNickname} onChange={(e) => setAccountNickname(e.target.value)} />
          </FormRow>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button className="bg-[#0069B9] hover:bg-[#0057A0]" onClick={handleSave}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function FormRow({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[160px_1fr] items-start gap-3">
      <Label className="text-sm font-medium text-gray-700 pt-2">
        {label} {required && <span className="text-red-500">•</span>}
      </Label>
      <div>{children}</div>
    </div>
  )
}
