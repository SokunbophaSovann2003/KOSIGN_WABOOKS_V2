"use client"

import { useMemo, useState, useCallback } from "react"
import { useConfirmStore } from "@/stores/confirmStore"
import { usePersistedState } from "@/hooks/usePersistedState"
import { AdvancedDateRangePicker } from "@/components/shared/AdvancedDateRangePicker"
import { PageHeader } from "@/components/layout/PageHeader"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import {
  Popover, PopoverContent, PopoverTrigger,
} from "@/components/ui/popover"
import {
  Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList,
} from "@/components/ui/command"
import { Plus, Download, Printer, Trash2, Search, Paperclip, ArrowUp, ArrowDown, ChevronsUpDown, X, Check } from "lucide-react"
import { BulkActionBar } from "@/components/shared/BulkActionBar"
import { mockCheques, saveCheques, type Cheque, type ChequeStatus } from "@/lib/mockData/cheques.mock"
import { mockUSDAccounts, mockKHRAccounts } from "@/lib/mockData/bankAccounts.mock"
import { mockContacts } from "@/lib/mockData/contacts.mock"
import { cn, parseDDMMYYYYMs } from "@/lib/utils"
import { toast } from "sonner"
import { exportChequesToExcel } from "@/lib/export-excel"
import { format as formatDate } from "date-fns"
import { unsettleByPaymentReference } from "@/lib/utils/cashFlowMatcher"

type SortKey = "date" | "type" | "name" | "currency" | "amount" | "issuedBank" | "chequeNo" | "purposeAccount" | "status" | "description"
type CurrencyFilter = "all" | "USD" | "KHR"
type TypeFilter = "all" | "Credit" | "Debit"

const PURPOSE_OPTIONS = [
  "A/R Received", "A/P Paid", "Simplified Receipt Paid", "Loan Repayment", "Bank Fee", "Other",
]

function todayDDMMYYYY(): string {
  const d = new Date()
  return `${String(d.getDate()).padStart(2, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${d.getFullYear()}`
}

interface ChequeDraft {
  id?: string
  type: "Credit" | "Debit"
  date: string
  name: string
  currency: "USD" | "KHR"
  amount: number
  issuedBank: string
  chequeNo: string
  purposeAccount: string
  description: string
  status: ChequeStatus
  proof: string
}

function emptyDraft(): ChequeDraft {
  return {
    type: "Credit", date: todayDDMMYYYY(), name: "", currency: "KHR", amount: 0,
    issuedBank: "", chequeNo: "", purposeAccount: "", description: "", status: "Issued", proof: "",
  }
}

export default function ChequePage() {
  const [tick, setTick] = useState(0)
  const showConfirm = useConfirmStore((s) => s.show)

  // Filters
  const [search, setSearch] = useState("")
  const [dateFromIso, setDateFromIso] = usePersistedState<string | null>("wabooks_cheque_filter_date_from", null)
  const [dateToIso, setDateToIso] = usePersistedState<string | null>("wabooks_cheque_filter_date_to", null)
  const dateFrom = useMemo(() => (dateFromIso ? new Date(dateFromIso) : undefined), [dateFromIso])
  const dateTo = useMemo(() => (dateToIso ? new Date(dateToIso) : undefined), [dateToIso])
  const setDateFrom = useCallback((d: Date | undefined) => setDateFromIso(d ? d.toISOString() : null), [setDateFromIso])
  const setDateTo = useCallback((d: Date | undefined) => setDateToIso(d ? d.toISOString() : null), [setDateToIso])
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all")
  const [currencyFilter, setCurrencyFilter] = useState<CurrencyFilter>("all")

  // Sort & paging
  const [sortKey, setSortKey] = useState<SortKey>("date")
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc")
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(15)

  // Selection
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())

  // Modal
  const [showAdd, setShowAdd] = useState(false)
  const [editing, setEditing] = useState<Cheque | null>(null)
  const [draft, setDraft] = useState<ChequeDraft>(emptyDraft())
  const [nameMode, setNameMode] = useState<"contact" | "manual">("contact")
  const [namePopoverOpen, setNamePopoverOpen] = useState(false)

  const banks = useMemo(() => {
    const set = new Set<string>([...mockUSDAccounts, ...mockKHRAccounts].map((a) => a.bank))
    return Array.from(set).sort()
  }, [])
  const contactNames = useMemo(() => Array.from(new Set(mockContacts.map((c) => c.displayName))).sort(), [])

  const filtered = useMemo(() => {
    // eslint-disable-next-line @typescript-eslint/no-unused-expressions
    tick
    let rows = [...mockCheques]
    if (typeFilter !== "all") rows = rows.filter((c) => c.type === typeFilter)
    if (currencyFilter !== "all") rows = rows.filter((c) => c.currency === currencyFilter)
    if (dateFrom) rows = rows.filter((c) => parseDDMMYYYYMs(c.date) >= dateFrom.getTime())
    if (dateTo) rows = rows.filter((c) => parseDDMMYYYYMs(c.date) <= dateTo.getTime())
    if (search.trim()) {
      const q = search.trim().toLowerCase()
      rows = rows.filter((c) =>
        c.name.toLowerCase().includes(q) ||
        c.chequeNo.toLowerCase().includes(q) ||
        c.issuedBank.toLowerCase().includes(q) ||
        (c.purposeAccount || "").toLowerCase().includes(q)
      )
    }
    rows.sort((a, b) => {
      let av: string | number = ""
      let bv: string | number = ""
      if (sortKey === "date") { av = parseDDMMYYYYMs(a.date); bv = parseDDMMYYYYMs(b.date) }
      else if (sortKey === "amount") { av = a.amount; bv = b.amount }
      else { av = (a[sortKey] as string) || ""; bv = (b[sortKey] as string) || "" }
      if (av < bv) return sortDir === "asc" ? -1 : 1
      if (av > bv) return sortDir === "asc" ? 1 : -1
      return 0
    })
    return rows
  }, [tick, typeFilter, currencyFilter, dateFrom, dateTo, search, sortKey, sortDir])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const pageRows = filtered.slice((page - 1) * pageSize, page * pageSize)

  const usd = filtered.filter((c) => c.currency === "USD")
  const khr = filtered.filter((c) => c.currency === "KHR")
  const usdCredit = usd.filter((c) => c.type === "Credit").reduce((s, c) => s + c.amount, 0)
  const usdDebit = usd.filter((c) => c.type === "Debit").reduce((s, c) => s + c.amount, 0)
  const khrCredit = khr.filter((c) => c.type === "Credit").reduce((s, c) => s + c.amount, 0)
  const khrDebit = khr.filter((c) => c.type === "Debit").reduce((s, c) => s + c.amount, 0)

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortDir(sortDir === "asc" ? "desc" : "asc")
    else { setSortKey(key); setSortDir("asc") }
  }
  function SortIcon({ k }: { k: SortKey }) {
    if (sortKey !== k) return <ChevronsUpDown className="inline h-3 w-3 ml-1 text-gray-400" />
    return sortDir === "asc"
      ? <ArrowUp className="inline h-3 w-3 ml-1" />
      : <ArrowDown className="inline h-3 w-3 ml-1" />
  }

  function toggleSelect(id: string) {
    const s = new Set(selectedIds)
    if (s.has(id)) s.delete(id); else s.add(id)
    setSelectedIds(s)
  }
  function toggleSelectAllPage() {
    if (pageRows.every((r) => selectedIds.has(r.id))) {
      const s = new Set(selectedIds)
      pageRows.forEach((r) => s.delete(r.id))
      setSelectedIds(s)
    } else {
      const s = new Set(selectedIds)
      pageRows.forEach((r) => s.add(r.id))
      setSelectedIds(s)
    }
  }

  async function bulkDelete() {
    if (selectedIds.size === 0) {
      toast.info("Select cheques to delete")
      return
    }
    const confirmed = await showConfirm(`Delete ${selectedIds.size} cheque(s)? This cannot be undone.`)
    if (!confirmed) return
    selectedIds.forEach((id) => {
      const i = mockCheques.findIndex((c) => c.id === id)
      if (i >= 0) {
        mockCheques.splice(i, 1)
      }
    })
    saveCheques()
    setSelectedIds(new Set())
    setTick((n) => n + 1)
    toast.success(`Deleted ${selectedIds.size} cheque(s)`)
  }

  function openCheque(c: Cheque) {
    setEditing(c)
    setDraft({ ...c })
    setShowAdd(false)
    setNameMode(contactNames.includes(c.name) ? "contact" : "manual")
    setNamePopoverOpen(false)
  }

  function openAdd() {
    setEditing(null)
    setDraft(emptyDraft())
    setShowAdd(true)
    setNameMode("contact")
    setNamePopoverOpen(false)
  }

  function handleSave() {
    if (!draft.chequeNo.trim()) { toast.error("Cheque No. is required"); return }
    if (!draft.name.trim()) { toast.error("Name is required"); return }
    if (draft.amount <= 0) { toast.error("Amount must be greater than 0"); return }

    if (editing) {
      const i = mockCheques.findIndex((c) => c.id === editing.id)
      if (i >= 0) {
        const wasCleared = editing.status === "Cleared"
        const isCleared = draft.status === "Cleared"
        mockCheques[i] = { ...editing, ...draft }

        if (wasCleared && !isCleared) {
          unsettleByPaymentReference(`Cheque ${editing.chequeNo}`)
        }
      }
      saveCheques()
      toast.success("Cheque updated")
    } else {
      const newCheque: Cheque = { id: `cq-${Date.now()}`, ...draft }
      mockCheques.unshift(newCheque)
      saveCheques()
      toast.success("Cheque created")
    }
    setShowAdd(false)
    setEditing(null)
    setTick((n) => n + 1)
  }

  async function handleDeleteOne() {
    if (!editing) return
    const confirmed = await showConfirm(`Delete cheque ${editing.chequeNo}?`)
    if (!confirmed) return
    const i = mockCheques.findIndex((c) => c.id === editing.id)
    if (i >= 0) mockCheques.splice(i, 1)
    saveCheques()
    setEditing(null)
    setTick((n) => n + 1)
    toast.success("Cheque deleted")
  }

  function handleAttach() {
    const filename = prompt("Proof file name (mock):")
    if (filename) setDraft({ ...draft, proof: filename })
  }

  return (
    <div>
      <div className="flex items-start justify-between mb-4">
        <PageHeader title="Cheque" />
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => {
            if (filtered.length === 0) { toast.error("No cheques to export"); return }
            const to = dateTo ?? new Date()
            const from = dateFrom ?? (() => { const d = new Date(to); d.setFullYear(d.getFullYear() - 1); return d })()
            exportChequesToExcel(filtered, `Cheque _${formatDate(new Date(), "ddMMyyyy")}.xlsx`, { from, to })
          }}><Download className="h-4 w-4 mr-1" /> Excel</Button>
          <Button variant="outline" size="sm"><Printer className="h-4 w-4 mr-1" /> Print</Button>
          <Button size="sm" className="bg-[#0069B9] hover:bg-[#0057A0]" onClick={openAdd}>
            <Plus className="h-4 w-4 mr-1" /> Add
          </Button>
        </div>
      </div>

      {/* Filter row */}
      <div className="flex flex-wrap items-center gap-3 mb-3">
        <AdvancedDateRangePicker
          from={dateFrom}
          to={dateTo}
          onApply={(f, t) => { setDateFrom(f); setDateTo(t) }}
        />
        <Select value={typeFilter} onValueChange={(v) => setTypeFilter(v as TypeFilter)}>
          <SelectTrigger className="w-28"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All</SelectItem>
            <SelectItem value="Credit">Credit</SelectItem>
            <SelectItem value="Debit">Debit</SelectItem>
          </SelectContent>
        </Select>
        <RadioGroup
          value={currencyFilter}
          onValueChange={(v) => setCurrencyFilter(v as CurrencyFilter)}
          className="flex gap-3"
        >
          <div className="flex items-center gap-1"><RadioGroupItem value="all" id="cur-all" /><Label htmlFor="cur-all" className="font-normal text-sm cursor-pointer">All</Label></div>
          <div className="flex items-center gap-1"><RadioGroupItem value="KHR" id="cur-khr" /><Label htmlFor="cur-khr" className="font-normal text-sm cursor-pointer">KHR</Label></div>
          <div className="flex items-center gap-1"><RadioGroupItem value="USD" id="cur-usd" /><Label htmlFor="cur-usd" className="font-normal text-sm cursor-pointer">USD</Label></div>
        </RadioGroup>
        <div className="ml-auto relative">
          <Search className="absolute left-2 top-2.5 h-4 w-4 text-gray-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search"
            className="pl-7 w-56"
          />
        </div>
      </div>

      <BulkActionBar
        selectedCount={selectedIds.size}
        onDelete={bulkDelete}
      />

      {/* Table */}
      <div className="bg-white rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10">
                <Checkbox
                  checked={pageRows.length > 0 && pageRows.every((r) => selectedIds.has(r.id))}
                  onCheckedChange={toggleSelectAllPage}
                />
              </TableHead>
              <TableHead className="cursor-pointer select-none" onClick={() => toggleSort("date")}>Date<SortIcon k="date" /></TableHead>
              <TableHead className="cursor-pointer select-none" onClick={() => toggleSort("type")}>Type<SortIcon k="type" /></TableHead>
              <TableHead className="cursor-pointer select-none" onClick={() => toggleSort("name")}>Name<SortIcon k="name" /></TableHead>
              <TableHead className="cursor-pointer select-none" onClick={() => toggleSort("currency")}>Currency<SortIcon k="currency" /></TableHead>
              <TableHead className="cursor-pointer select-none text-right" onClick={() => toggleSort("amount")}>Amount<SortIcon k="amount" /></TableHead>
              <TableHead className="cursor-pointer select-none" onClick={() => toggleSort("issuedBank")}>Issued Bank<SortIcon k="issuedBank" /></TableHead>
              <TableHead className="cursor-pointer select-none" onClick={() => toggleSort("chequeNo")}>Cheque No<SortIcon k="chequeNo" /></TableHead>
              <TableHead className="cursor-pointer select-none" onClick={() => toggleSort("purposeAccount")}>Purpose/Account<SortIcon k="purposeAccount" /></TableHead>
              <TableHead className="cursor-pointer select-none" onClick={() => toggleSort("status")}>Status<SortIcon k="status" /></TableHead>
              <TableHead className="cursor-pointer select-none" onClick={() => toggleSort("description")}>Description<SortIcon k="description" /></TableHead>
              <TableHead className="w-10"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pageRows.length === 0 ? (
              <TableRow><TableCell colSpan={12} className="text-center text-gray-400 py-12">No cheques found.</TableCell></TableRow>
            ) : pageRows.map((c) => (
              <TableRow key={c.id} className="cursor-pointer hover:bg-gray-50" onClick={() => openCheque(c)}>
                <TableCell onClick={(e) => e.stopPropagation()}>
                  <Checkbox checked={selectedIds.has(c.id)} onCheckedChange={() => toggleSelect(c.id)} />
                </TableCell>
                <TableCell className="text-sm">{c.date}</TableCell>
                <TableCell className="text-sm">{c.type}</TableCell>
                <TableCell className="text-sm font-medium">{c.name}</TableCell>
                <TableCell className="text-sm">{c.currency}</TableCell>
                <TableCell className={cn("text-sm text-right font-medium", c.type === "Credit" ? "text-emerald-600" : "text-gray-700")}>
                  {c.currency === "USD"
                    ? `$${c.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}`
                    : `R${c.amount.toLocaleString()}`}
                </TableCell>
                <TableCell className="text-sm">{c.issuedBank}</TableCell>
                <TableCell className="text-sm font-mono">{c.chequeNo}</TableCell>
                <TableCell className="text-sm text-gray-600">{c.purposeAccount || ""}</TableCell>
                <TableCell className="text-sm">{c.status}</TableCell>
                <TableCell className="text-sm text-gray-600 max-w-[160px] truncate" title={c.description}>{c.description || ""}</TableCell>
                <TableCell className="text-right">
                  {c.proof && <Paperclip className="h-4 w-4 text-gray-500 inline" />}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Footer totals */}
      <div className="bg-gray-50 border-t border-l border-r border-b rounded-b-lg px-4 py-3 space-y-1 text-sm">
        {khr.length > 0 && (
          <div className="flex justify-between">
            <span className="text-gray-600">Total (KHR) · {khr.length} transaction(s)</span>
            <span className="font-medium">Credit R{khrCredit.toLocaleString()} &nbsp;&nbsp; Debit R{khrDebit.toLocaleString()}</span>
          </div>
        )}
        {usd.length > 0 && (
          <div className="flex justify-between">
            <span className="text-gray-600">Total(USD) · {usd.length} transaction(s)</span>
            <span className="font-medium">Credit ${usdCredit.toLocaleString(undefined, { minimumFractionDigits: 2 })} &nbsp;&nbsp; Debit ${usdDebit.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
          </div>
        )}
      </div>

      {/* Pagination */}
      <div className="flex items-center gap-2 mt-3 text-sm">
        <Select value={String(pageSize)} onValueChange={(v) => { setPageSize(parseInt(v, 10)); setPage(1) }}>
          <SelectTrigger className="w-20"><SelectValue /></SelectTrigger>
          <SelectContent>
            {[10, 15, 25, 50].map((n) => <SelectItem key={n} value={String(n)}>{n}</SelectItem>)}
          </SelectContent>
        </Select>
        <div className="ml-auto flex items-center gap-1">
          <Button variant="outline" size="icon" className="h-[30px] w-7" disabled={page === 1} onClick={() => setPage(1)}>«</Button>
          <Button variant="outline" size="icon" className="h-[30px] w-7" disabled={page === 1} onClick={() => setPage(page - 1)}>‹</Button>
          <span className="px-3 text-gray-600">{page} / {totalPages}</span>
          <Button variant="outline" size="icon" className="h-[30px] w-7" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>›</Button>
          <Button variant="outline" size="icon" className="h-[30px] w-7" disabled={page >= totalPages} onClick={() => setPage(totalPages)}>»</Button>
        </div>
      </div>

      {/* New / Edit Cheque modal */}
      <Dialog
        open={showAdd || !!editing}
        onOpenChange={(open) => { if (!open) { setShowAdd(false); setEditing(null) } }}
      >
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "Cheque Details" : "New Cheque (Manual)"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="grid grid-cols-[120px_1fr] items-center gap-3">
              <Label className="text-sm">Type <span className="text-red-500">•</span></Label>
              <RadioGroup value={draft.type} onValueChange={(v) => setDraft({ ...draft, type: v as "Credit" | "Debit" })} className="flex gap-4">
                <div className="flex items-center gap-2"><RadioGroupItem value="Credit" id="t-credit" /><Label htmlFor="t-credit" className="font-normal cursor-pointer">Credit</Label></div>
                <div className="flex items-center gap-2"><RadioGroupItem value="Debit" id="t-debit" /><Label htmlFor="t-debit" className="font-normal cursor-pointer">Debit</Label></div>
              </RadioGroup>
            </div>
            <div className="grid grid-cols-[120px_1fr] items-center gap-3">
              <Label className="text-sm">Date <span className="text-red-500">•</span></Label>
              <Input
                type="date"
                value={/^\d{2}-\d{2}-\d{4}$/.test(draft.date) ? draft.date.split("-").reverse().join("-") : ""}
                onChange={(e) => {
                  if (!e.target.value) return
                  const [y, m, d] = e.target.value.split("-")
                  setDraft({ ...draft, date: `${d}-${m}-${y}` })
                }}
              />
            </div>
            <div className="grid grid-cols-[120px_1fr] items-center gap-3">
              <Label className="text-sm">Name <span className="text-red-500">•</span></Label>
              <div className="flex items-center gap-2">
                {nameMode === "contact" ? (
                  <Popover open={namePopoverOpen} onOpenChange={setNamePopoverOpen}>
                    <PopoverTrigger asChild>
                      <button
                        type="button"
                        className={cn(
                          "flex-1 flex items-center justify-between h-[30px] rounded-[5px] border border-[#ECEFF1] bg-background pl-[10px] pr-[8px] text-[14px]",
                          "hover:bg-accent focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
                          !draft.name && "text-muted-foreground"
                        )}
                      >
                        <span className="truncate">{draft.name || "Select"}</span>
                        <Search className="h-4 w-4 opacity-40 shrink-0 ml-2" />
                      </button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[260px] p-0" align="start">
                      <Command>
                        <CommandInput placeholder="Search contact..." />
                        <CommandList>
                          <CommandEmpty>No contact found.</CommandEmpty>
                          <CommandGroup>
                            {contactNames.map((n) => (
                              <CommandItem
                                key={n}
                                value={n}
                                onSelect={(val) => {
                                  setDraft({ ...draft, name: val })
                                  setNamePopoverOpen(false)
                                }}
                              >
                                <Check className={cn("mr-2 h-4 w-4 shrink-0", draft.name === n ? "opacity-100" : "opacity-0")} />
                                {n}
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                ) : (
                  <Input
                    className="flex-1"
                    placeholder="Please enter name"
                    value={draft.name}
                    onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  />
                )}
                <button
                  type="button"
                  onClick={() => { setNameMode(nameMode === "contact" ? "manual" : "contact"); setDraft({ ...draft, name: "" }) }}
                  className={cn(
                    "flex items-center gap-1.5 py-1 rounded-full text-xs font-medium text-white transition-colors shrink-0",
                    nameMode === "contact" ? "bg-[#0069B9] pl-3 pr-1" : "bg-[#2a9d8f] pl-1 pr-3"
                  )}
                >
                  <span className={cn(
                    "h-5 w-5 rounded-full bg-white transition-all shrink-0",
                    nameMode === "contact" && "order-last"
                  )} />
                  {nameMode === "contact" ? "Contacts" : "Manual"}
                </button>
              </div>
            </div>
            <div className="grid grid-cols-[120px_1fr] items-center gap-3">
              <Label className="text-sm">Currency</Label>
              <RadioGroup value={draft.currency} onValueChange={(v) => setDraft({ ...draft, currency: v as "USD" | "KHR" })} className="flex gap-4">
                <div className="flex items-center gap-2"><RadioGroupItem value="KHR" id="cu-khr" /><Label htmlFor="cu-khr" className="font-normal cursor-pointer">KHR</Label></div>
                <div className="flex items-center gap-2"><RadioGroupItem value="USD" id="cu-usd" /><Label htmlFor="cu-usd" className="font-normal cursor-pointer">USD</Label></div>
              </RadioGroup>
            </div>
            <div className="grid grid-cols-[120px_1fr] items-center gap-3">
              <Label className="text-sm">Amount <span className="text-red-500">•</span></Label>
              <Input type="number" step="0.01" min="0" value={draft.amount} onChange={(e) => setDraft({ ...draft, amount: parseFloat(e.target.value) || 0 })} />
            </div>
            <div className="grid grid-cols-[120px_1fr] items-center gap-3">
              <Label className="text-sm">Issuing Bank</Label>
              <Select value={draft.issuedBank} onValueChange={(v) => setDraft({ ...draft, issuedBank: v })}>
                <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  {banks.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-[120px_1fr] items-center gap-3">
              <Label className="text-sm">Cheque No. <span className="text-red-500">•</span></Label>
              <Input value={draft.chequeNo} onChange={(e) => setDraft({ ...draft, chequeNo: e.target.value })} />
            </div>
            <div className="grid grid-cols-[120px_1fr] items-center gap-3">
              <Label className="text-sm">Purpose</Label>
              <Select value={draft.purposeAccount} onValueChange={(v) => setDraft({ ...draft, purposeAccount: v })}>
                <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  {PURPOSE_OPTIONS.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-[120px_1fr] items-center gap-3">
              <Label className="text-sm">Description</Label>
              <Input value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
            </div>
            <div className="grid grid-cols-[120px_1fr] items-center gap-3">
              <Label className="text-sm">Status</Label>
              <Select value={draft.status} onValueChange={(v) => setDraft({ ...draft, status: v as ChequeStatus })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Issued">Issued</SelectItem>
                  <SelectItem value="Cleared">Cleared</SelectItem>
                  <SelectItem value="Cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-[120px_1fr] items-center gap-3">
              <Label className="text-sm">Proof</Label>
              <div className="flex items-center gap-2">
                {draft.proof ? (
                  <>
                    <Paperclip className="h-4 w-4 text-gray-500" />
                    <span className="text-sm text-gray-700">{draft.proof}</span>
                    <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setDraft({ ...draft, proof: "" })}>
                      <X className="h-3 w-3" />
                    </Button>
                  </>
                ) : (
                  <Button variant="link" size="sm" className="px-0 text-blue-600" onClick={handleAttach}>
                    <Paperclip className="h-4 w-4 mr-1" /> Attach
                  </Button>
                )}
              </div>
            </div>
          </div>
          <DialogFooter className="justify-between sm:justify-between">
            {editing ? (
              <Button variant="outline" className="text-red-600 border-red-200 hover:bg-red-50" onClick={handleDeleteOne}>
                <Trash2 className="h-4 w-4 mr-1" /> Delete
              </Button>
            ) : (
              <Button variant="outline" onClick={() => { setShowAdd(false); setEditing(null) }}>Cancel</Button>
            )}
            <Button className="bg-[#0069B9] hover:bg-[#0057A0]" onClick={handleSave}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
