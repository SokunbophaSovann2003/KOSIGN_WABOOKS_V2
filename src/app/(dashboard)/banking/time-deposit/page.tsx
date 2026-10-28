"use client"

import { useState, useMemo, useEffect } from "react"
import { PageHeader } from "@/components/layout/PageHeader"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Check, ChevronsUpDown, Plus, Download, Printer, Trash2, Pencil, Search } from "lucide-react"
import { useConfirmStore } from "@/stores/confirmStore"
import { cn } from "@/lib/utils"
import { mockTimeDeposits, type TimeDeposit } from "@/lib/mockData/timeDeposits.mock"
import { NewBankAccountModal } from "@/components/banking/NewBankAccountModal"
import { toast } from "sonner"
import { exportTimeDepositsToExcel } from "@/lib/export-excel"
import { printTimeDeposits } from "@/lib/print-table"
import { format as formatDate } from "date-fns"

const BANK_OPTIONS = [
  "ABA Bank", "ACLEDA Bank", "Canadia Bank", "Sacombank", "PPCB",
  "Sathapana Bank", "FTBC", "Maybank", "ANZ Royal Bank", "Wing Bank",
  "Prince Bank", "Chip Mong Bank", "CPBank", "SBI LY HOUR Bank",
  "Bred Bank", "Booyoung Khmer Bank", "Amret", "Hattha Bank",
]

export default function TimeDepositPage() {
  const showConfirm = useConfirmStore((s) => s.show)
  const [deposits, setDeposits] = useState(mockTimeDeposits)
  const [selected, setSelected] = useState<TimeDeposit | null>(null)
  const [isEditing, setIsEditing] = useState(false)
  const [showAdd, setShowAdd] = useState(false)
  const [search, setSearch] = useState("")
  const [currencyFilter, setCurrencyFilter] = useState<"All" | "USD" | "KHR">("All")

  // Edit form state
  const [formBank, setFormBank] = useState("")
  const [bankOpen, setBankOpen] = useState(false)
  const [formAccountNo, setFormAccountNo] = useState("")
  const [formDepositTitle, setFormDepositTitle] = useState("")
  const [formAccountCategory, setFormAccountCategory] = useState<"Fixed Deposit" | "Installment Deposit">("Fixed Deposit")
  const [formOpeningDate, setFormOpeningDate] = useState("")
  const [formMaturityDate, setFormMaturityDate] = useState("")
  const [formCurrency, setFormCurrency] = useState<"USD" | "KHR">("KHR")
  const [formSubscriptionAmount, setFormSubscriptionAmount] = useState("")
  const [formBalance, setFormBalance] = useState("")
  const [formMonthlyPayment, setFormMonthlyPayment] = useState("")
  const [formInterestRate, setFormInterestRate] = useState("")
  const [formAccountNickname, setFormAccountNickname] = useState("")

  useEffect(() => {
    if (isEditing && selected) {
      setFormBank(selected.bank)
      setBankOpen(false)
      setFormAccountNo(selected.accountNo)
      setFormDepositTitle(selected.depositTitle || "")
      setFormAccountCategory(selected.accountCategory as "Fixed Deposit" | "Installment Deposit")
      setFormOpeningDate(selected.openingDate)
      setFormMaturityDate(selected.maturityDate)
      setFormCurrency(selected.currency)
      setFormSubscriptionAmount(String(selected.subscriptionAmount))
      setFormBalance(String(selected.balance))
      setFormMonthlyPayment(String(selected.monthlyPayment || 0))
      setFormInterestRate(String(selected.interestRate || 0))
      setFormAccountNickname(selected.accountNickname)
    }
  }, [isEditing, selected])

  const filtered = useMemo(() => deposits.filter(d => {
    const matchCurrency = currencyFilter === "All" || d.currency === currencyFilter
    const q = search.toLowerCase()
    const matchSearch = !q ||
      d.bank.toLowerCase().includes(q) ||
      d.accountNo.toLowerCase().includes(q) ||
      d.accountNickname.toLowerCase().includes(q) ||
      (d.depositTitle || "").toLowerCase().includes(q)
    return matchCurrency && matchSearch
  }), [deposits, search, currencyFilter])

  const usdDeposits = filtered.filter(d => d.currency === "USD")
  const khrDeposits = filtered.filter(d => d.currency === "KHR")

  function handleSaveEdit() {
    if (!formBank.trim()) { toast.error("Bank is required"); return }
    if (!formAccountNo.trim()) { toast.error("Account No. is required"); return }
    if (!formBalance.trim()) { toast.error("Balance is required"); return }
    const balanceNum = parseFloat(formBalance)
    if (isNaN(balanceNum)) { toast.error("Balance must be a number"); return }

    const updated: TimeDeposit = {
      ...selected!,
      bank: formBank,
      accountNo: formAccountNo,
      depositTitle: formDepositTitle,
      accountCategory: formAccountCategory,
      openingDate: formOpeningDate,
      maturityDate: formMaturityDate,
      currency: formCurrency,
      subscriptionAmount: parseFloat(formSubscriptionAmount) || 0,
      balance: balanceNum,
      monthlyPayment: parseFloat(formMonthlyPayment) || 0,
      interestRate: parseFloat(formInterestRate) || 0,
      accountNickname: formAccountNickname,
    }
    setDeposits(prev => prev.map(d => d.id === selected!.id ? updated : d))
    setSelected(updated)
    setIsEditing(false)
    toast.success("Changes saved")
  }

  return (
    <div>
      <PageHeader title="Time Deposit" description="Manage fixed and installment deposits" />

      <div className="flex items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          <div className="relative w-64">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
            <Input
              placeholder="Search bank, account no, nickname..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-8"
            />
          </div>
          <Select value={currencyFilter} onValueChange={v => setCurrencyFilter(v as typeof currencyFilter)}>
            <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="All">All Currency</SelectItem>
              <SelectItem value="USD">USD</SelectItem>
              <SelectItem value="KHR">KHR</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => {
            if (deposits.length === 0) { toast.error("No time deposits to export"); return }
            exportTimeDepositsToExcel(deposits, `Time Deposit_${formatDate(new Date(), "ddMMyyyy")}.xlsx`)
          }}><Download className="h-4 w-4 mr-1" /> Excel</Button>
          <Button variant="outline" size="sm" onClick={() => {
            if (deposits.length === 0) { toast.error("No time deposits to print"); return }
            printTimeDeposits(deposits)
          }}><Printer className="h-4 w-4 mr-1" /> Print</Button>
          <Button size="sm" className="bg-[#0069B9] hover:bg-[#0057A0]" onClick={() => setShowAdd(true)}>
            <Plus className="h-4 w-4 mr-1" /> Add
          </Button>
        </div>
      </div>

      <div className="bg-white rounded-lg border">
        <Table>
          <TableHeader><TableRow>
            <TableHead>Bank</TableHead><TableHead>Account No.</TableHead><TableHead>Account Nickname</TableHead>
            <TableHead>Deposit Title</TableHead><TableHead>Maturity Date</TableHead><TableHead>Currency</TableHead>
            <TableHead className="text-right">Subscription</TableHead><TableHead className="text-right">Installment</TableHead><TableHead className="text-right">Balance</TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {filtered.map(d => (
              <TableRow key={d.id} className="cursor-pointer hover:bg-gray-50" onClick={() => setSelected(d)}>
                <TableCell className="text-sm font-medium">{d.bank}</TableCell>
                <TableCell className="text-sm font-mono">{d.accountNo}</TableCell>
                <TableCell className="text-sm">{d.accountNickname}</TableCell>
                <TableCell className="text-sm">{d.depositTitle || "—"}</TableCell>
                <TableCell className="text-sm">{d.maturityDate}</TableCell>
                <TableCell className="text-sm">{d.currency}</TableCell>
                <TableCell className="text-sm text-right">{d.currency === "USD" ? `$${d.subscriptionAmount.toLocaleString(undefined, {minimumFractionDigits: 2})}` : `R${d.subscriptionAmount.toLocaleString()}`}</TableCell>
                <TableCell className="text-sm text-right">{d.currency === "USD" ? `$${d.installmentAmount.toLocaleString(undefined, {minimumFractionDigits: 2})}` : `R${d.installmentAmount.toLocaleString()}`}</TableCell>
                <TableCell className="text-sm text-right font-medium">{d.currency === "USD" ? `$${d.balance.toLocaleString(undefined, {minimumFractionDigits: 2})}` : `R${d.balance.toLocaleString()}`}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="bg-gray-50 border-t border-l border-r border-b rounded-b-lg px-4 py-3 space-y-1.5">
        {khrDeposits.length > 0 && (
          <div className="grid grid-cols-[1fr_auto_auto_auto] gap-6 text-sm">
            <span className="text-gray-500">Total(KHR) · {khrDeposits.length} account(s)</span>
            <span className="font-medium text-right min-w-[120px]">R{khrDeposits.reduce((s,d) => s+d.subscriptionAmount, 0).toLocaleString()}</span>
            <span className="font-medium text-right min-w-[120px]">R{khrDeposits.reduce((s,d) => s+(d.installmentAmount||0), 0).toLocaleString()}</span>
            <span className="font-semibold text-right min-w-[120px]">R{khrDeposits.reduce((s,d) => s+d.balance, 0).toLocaleString()}</span>
          </div>
        )}
        {usdDeposits.length > 0 && (
          <div className="grid grid-cols-[1fr_auto_auto_auto] gap-6 text-sm">
            <span className="text-gray-500">Total(USD) · {usdDeposits.length} account(s)</span>
            <span className="font-medium text-right min-w-[120px]">${usdDeposits.reduce((s,d) => s+d.subscriptionAmount, 0).toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
            <span className="font-medium text-right min-w-[120px]">${usdDeposits.reduce((s,d) => s+(d.installmentAmount||0), 0).toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
            <span className="font-semibold text-right min-w-[120px]">${usdDeposits.reduce((s,d) => s+d.balance, 0).toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
          </div>
        )}
      </div>

      {/* Add — reuses NewBankAccountModal locked to Time Deposits */}
      <NewBankAccountModal
        open={showAdd}
        onOpenChange={setShowAdd}
        initialType="Time Deposits"
        onSaved={() => setDeposits([...mockTimeDeposits])}
      />

      {/* Detail / Edit Modal */}
      <Dialog open={!!selected} onOpenChange={open => { if (!open) { setSelected(null); setIsEditing(false) } }}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">

          {/* VIEW MODE */}
          {selected && !isEditing && (
            <>
              <DialogHeader><DialogTitle>Time Deposit Details</DialogTitle></DialogHeader>
              <div className="space-y-3 py-2">
                {[
                  ["Account Type", "Time Deposits"],
                  ["Bank", selected.bank],
                  ["Account No.", selected.accountNo],
                  ["Deposit Title", selected.depositTitle || "—"],
                  ["Account Category", selected.accountCategory],
                  ["Opening Date", selected.openingDate],
                  ["Maturity Date", selected.maturityDate],
                  ["Currency", selected.currency],
                  ["Subscription Amount", selected.currency === "USD" ? `$${selected.subscriptionAmount.toLocaleString(undefined, {minimumFractionDigits:2})}` : `R${selected.subscriptionAmount.toLocaleString()}`],
                  ["Balance", selected.currency === "USD" ? `$${selected.balance.toLocaleString(undefined, {minimumFractionDigits:2})}` : `R${selected.balance.toLocaleString()}`],
                  ["Monthly Payment", selected.currency === "USD" ? `$${(selected.monthlyPayment||0).toLocaleString(undefined, {minimumFractionDigits:2})}` : `R${(selected.monthlyPayment||0).toLocaleString()}`],
                  ["Interest Rate", `${selected.interestRate || 0}%`],
                  ["Account Nickname", selected.accountNickname],
                ].map(([label, value]) => (
                  <div key={label} className="grid grid-cols-[160px_1fr] gap-2">
                    <span className="text-xs text-gray-500 pt-0.5">{label}</span>
                    <span className="text-sm font-medium">{value}</span>
                  </div>
                ))}
              </div>
              <DialogFooter className="justify-between">
                <Button variant="outline" className="text-red-600 border-red-200" onClick={async () => {
                  const confirmed = await showConfirm("Would you like to delete this time deposit?")
                  if (!confirmed) return
                  setDeposits(prev => prev.filter(d => d.id !== selected?.id))
                  setSelected(null)
                  setIsEditing(false)
                  toast.success("Deleted")
                }}>
                  <Trash2 className="h-4 w-4 mr-1" /> Delete
                </Button>
                <Button variant="outline" onClick={() => setIsEditing(true)}>
                  <Pencil className="h-4 w-4 mr-1" /> Edit
                </Button>
              </DialogFooter>
            </>
          )}

          {/* EDIT MODE */}
          {selected && isEditing && (
            <>
              <DialogHeader><DialogTitle>Time Deposit Details</DialogTitle></DialogHeader>
              <div className="space-y-3 py-2">
                <div><Label className="text-xs">Account Type *</Label>
                  <Select disabled defaultValue="Time Deposits">
                    <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="Time Deposits">Time Deposits</SelectItem></SelectContent>
                  </Select>
                </div>
                <div><Label className="text-xs">Bank *</Label>
                  <Popover open={bankOpen} onOpenChange={setBankOpen}>
                    <PopoverTrigger asChild>
                      <button type="button" className="flex h-[30px] w-full items-center justify-between rounded-[5px] border border-[#ECEFF1] bg-background pl-[10px] pr-[8px] text-[14px] mt-1 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2">
                        <span className={formBank ? "text-foreground" : "text-muted-foreground"}>{formBank || "Select bank"}</span>
                        <ChevronsUpDown className="h-4 w-4 text-gray-400 shrink-0" />
                      </button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
                      <Command>
                        <CommandInput placeholder="Search or type bank name..." onValueChange={v => setFormBank(v)} />
                        <CommandList>
                          <CommandEmpty><span className="text-sm text-muted-foreground px-2">Press Enter or select to use &quot;{formBank}&quot;</span></CommandEmpty>
                          <CommandGroup>
                            {BANK_OPTIONS.map(b => (
                              <CommandItem key={b} value={b} onSelect={() => { setFormBank(b); setBankOpen(false) }}>
                                <Check className={cn("mr-2 h-4 w-4", formBank === b ? "opacity-100" : "opacity-0")} />
                                {b}
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </div>
                <div><Label className="text-xs">Account No. *</Label><Input value={formAccountNo} onChange={e => setFormAccountNo(e.target.value)} className="mt-1" /></div>
                <div><Label className="text-xs">Deposit Title</Label><Input value={formDepositTitle} onChange={e => setFormDepositTitle(e.target.value)} className="mt-1" /></div>
                <div><Label className="text-xs">Account Category *</Label>
                  <RadioGroup value={formAccountCategory} onValueChange={v => setFormAccountCategory(v as typeof formAccountCategory)} className="flex gap-4 mt-1">
                    <div className="flex items-center gap-2"><RadioGroupItem value="Fixed Deposit" id="fd" /><Label htmlFor="fd">Fixed Deposit</Label></div>
                    <div className="flex items-center gap-2"><RadioGroupItem value="Installment Deposit" id="id" /><Label htmlFor="id">Installment Deposit</Label></div>
                  </RadioGroup>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label className="text-xs">Opening Date *</Label><Input value={formOpeningDate} onChange={e => setFormOpeningDate(e.target.value)} className="mt-1" /></div>
                  <div><Label className="text-xs">Maturity Date *</Label><Input value={formMaturityDate} onChange={e => setFormMaturityDate(e.target.value)} className="mt-1" /></div>
                </div>
                <div><Label className="text-xs">Currency *</Label>
                  <RadioGroup value={formCurrency} onValueChange={v => setFormCurrency(v as "USD" | "KHR")} className="flex gap-4 mt-1">
                    <div className="flex items-center gap-2"><RadioGroupItem value="KHR" id="k" /><Label htmlFor="k">KHR</Label></div>
                    <div className="flex items-center gap-2"><RadioGroupItem value="USD" id="u" /><Label htmlFor="u">USD</Label></div>
                  </RadioGroup>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label className="text-xs">Subscription Amount *</Label><Input type="number" value={formSubscriptionAmount} onChange={e => setFormSubscriptionAmount(e.target.value)} className="mt-1" /></div>
                  <div><Label className="text-xs">Balance *</Label><Input type="number" value={formBalance} onChange={e => setFormBalance(e.target.value)} className="mt-1" /></div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label className="text-xs">Monthly Payment</Label><Input type="number" value={formMonthlyPayment} onChange={e => setFormMonthlyPayment(e.target.value)} className="mt-1" /></div>
                  <div><Label className="text-xs">Interest Rate %</Label><Input type="number" value={formInterestRate} onChange={e => setFormInterestRate(e.target.value)} className="mt-1" step="0.01" /></div>
                </div>
                <div><Label className="text-xs">Account Nickname</Label><Input value={formAccountNickname} onChange={e => setFormAccountNickname(e.target.value)} className="mt-1" /></div>
              </div>
              <DialogFooter className="justify-between">
                <Button variant="outline" onClick={() => setIsEditing(false)}>Cancel</Button>
                <Button className="bg-[#0069B9] hover:bg-[#0057A0]" onClick={handleSaveEdit}>Save</Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
