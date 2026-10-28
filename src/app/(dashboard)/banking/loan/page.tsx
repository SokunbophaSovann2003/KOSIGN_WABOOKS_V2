"use client"

import { useMemo, useState } from "react"
import { useConfirmStore } from "@/stores/confirmStore"
import { PageHeader } from "@/components/layout/PageHeader"
import { Button } from "@/components/ui/button"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { Plus, Download, Printer, Trash2, Pencil, ArrowUp, ArrowDown, ChevronsUpDown, X } from "lucide-react"
import { mockLoans, type Loan } from "@/lib/mockData/loans.mock"
import { mockUSDAccounts, mockKHRAccounts } from "@/lib/mockData/bankAccounts.mock"
import { NewBankAccountModal } from "@/components/banking/NewBankAccountModal"
import { toast } from "sonner"
import { exportLoansToExcel } from "@/lib/export-excel"
import { format as formatDate } from "date-fns"
import { parseDDMMYYYYMs } from "@/lib/utils"

type SortKey = "bank" | "accountNo" | "accountNickname" | "loanTitle" | "currency" | "loanCommitment" | "loanBalance" | "maturityDate"

export default function LoanPage() {
  const [tick, setTick] = useState(0)
  const [selected, setSelected] = useState<Loan | null>(null)
  const showConfirm = useConfirmStore((s) => s.show)
  const [editMode, setEditMode] = useState(false)
  const [showAdd, setShowAdd] = useState(false)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(15)
  const [sortKey, setSortKey] = useState<SortKey>("bank")
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc")

  // Edit form draft
  const [draft, setDraft] = useState<Loan | null>(null)

  const allBanks = useMemo(() => {
    const set = new Set<string>([...mockUSDAccounts, ...mockKHRAccounts].map((a) => a.bank))
    return Array.from(set).sort()
  }, [])

  const sortedLoans = useMemo(() => {
    // eslint-disable-next-line @typescript-eslint/no-unused-expressions
    tick
    const rows = [...mockLoans]
    rows.sort((a, b) => {
      let av: string | number = ""
      let bv: string | number = ""
      if (sortKey === "loanCommitment") { av = a.loanCommitment; bv = b.loanCommitment }
      else if (sortKey === "loanBalance") { av = a.loanBalance; bv = b.loanBalance }
      else if (sortKey === "maturityDate") { av = parseDDMMYYYYMs(a.maturityDate); bv = parseDDMMYYYYMs(b.maturityDate) }
      else { av = (a[sortKey] as string) || ""; bv = (b[sortKey] as string) || "" }
      if (av < bv) return sortDir === "asc" ? -1 : 1
      if (av > bv) return sortDir === "asc" ? 1 : -1
      return 0
    })
    return rows
  }, [tick, sortKey, sortDir])

  const totalPages = Math.max(1, Math.ceil(sortedLoans.length / pageSize))
  const pageRows = sortedLoans.slice((page - 1) * pageSize, page * pageSize)

  const usd = sortedLoans.filter((l) => l.currency === "USD")
  const khr = sortedLoans.filter((l) => l.currency === "KHR")

  const fmt = (currency: "USD" | "KHR", v: number) =>
    currency === "USD"
      ? `$${v.toLocaleString(undefined, { minimumFractionDigits: 2 })}`
      : `R${v.toLocaleString()}`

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

  function openLoan(l: Loan) {
    setSelected(l)
    setDraft({ ...l })
    setEditMode(false)
  }

  function saveEdit() {
    if (!draft) return
    const i = mockLoans.findIndex((l) => l.id === draft.id)
    if (i >= 0) mockLoans[i] = { ...draft }
    setSelected({ ...draft })
    setEditMode(false)
    setTick((n) => n + 1)
    toast.success("Loan updated")
  }

  async function deleteLoan() {
    if (!selected) return
    const confirmed = await showConfirm(`Delete loan ${selected.accountNo}?`)
    if (!confirmed) return
    const i = mockLoans.findIndex((l) => l.id === selected.id)
    if (i >= 0) mockLoans.splice(i, 1)
    setSelected(null)
    setEditMode(false)
    setTick((n) => n + 1)
    toast.success("Loan deleted")
  }

  return (
    <div>
      <div className="flex items-start justify-between mb-4">
        <PageHeader title="Loan" />
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => {
            if (sortedLoans.length === 0) { toast.error("No loans to export"); return }
            exportLoansToExcel(sortedLoans, `Loan_${formatDate(new Date(), "ddMMyyyy")}.xlsx`)
          }}><Download className="h-4 w-4 mr-1" /> Excel</Button>
          <Button variant="outline" size="sm"><Printer className="h-4 w-4 mr-1" /> Print</Button>
          <Button size="sm" className="bg-[#0069B9] hover:bg-[#0057A0]" onClick={() => setShowAdd(true)}>
            <Plus className="h-4 w-4 mr-1" /> Add
          </Button>
        </div>
      </div>

      <div className="bg-white rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="cursor-pointer select-none" onClick={() => toggleSort("bank")}>Bank<SortIcon k="bank" /></TableHead>
              <TableHead className="cursor-pointer select-none" onClick={() => toggleSort("accountNo")}>Account No.<SortIcon k="accountNo" /></TableHead>
              <TableHead className="cursor-pointer select-none" onClick={() => toggleSort("accountNickname")}>Account Nickname<SortIcon k="accountNickname" /></TableHead>
              <TableHead className="cursor-pointer select-none" onClick={() => toggleSort("loanTitle")}>Loan Title<SortIcon k="loanTitle" /></TableHead>
              <TableHead className="cursor-pointer select-none" onClick={() => toggleSort("currency")}>Currency<SortIcon k="currency" /></TableHead>
              <TableHead className="cursor-pointer select-none text-right" onClick={() => toggleSort("loanCommitment")}>Loan Commitment<SortIcon k="loanCommitment" /></TableHead>
              <TableHead className="cursor-pointer select-none text-right" onClick={() => toggleSort("loanBalance")}>Loan Balance<SortIcon k="loanBalance" /></TableHead>
              <TableHead className="cursor-pointer select-none" onClick={() => toggleSort("maturityDate")}>Maturity Date<SortIcon k="maturityDate" /></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pageRows.length === 0 ? (
              <TableRow><TableCell colSpan={8} className="text-center text-gray-400 py-12">No loans found.</TableCell></TableRow>
            ) : pageRows.map((l) => (
              <TableRow key={l.id} className="cursor-pointer hover:bg-gray-50" onClick={() => openLoan(l)}>
                <TableCell className="text-sm font-medium">{l.bank}</TableCell>
                <TableCell className="text-sm font-mono text-emerald-600">{l.accountNo}</TableCell>
                <TableCell className="text-sm">{l.accountNickname}</TableCell>
                <TableCell className="text-sm">{l.loanTitle || "—"}</TableCell>
                <TableCell className="text-sm">{l.currency}</TableCell>
                <TableCell className="text-sm text-right">{fmt(l.currency, l.loanCommitment)}</TableCell>
                <TableCell className="text-sm text-right font-medium">{fmt(l.currency, l.loanBalance)}</TableCell>
                <TableCell className="text-sm">{l.maturityDate}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Footer totals */}
      <div className="bg-gray-50 border-t border-l border-r border-b rounded-b-lg px-4 py-3 space-y-1">
        {khr.length > 0 && (
          <div className="grid grid-cols-[1fr_auto_auto] gap-6 text-sm">
            <span className="text-gray-600">Total(KHR) · {khr.length} account(s)</span>
            <span className="font-medium text-right min-w-[120px]">R{khr.reduce((s, l) => s + l.loanCommitment, 0).toLocaleString()}</span>
            <span className="font-medium text-right min-w-[120px]">R{khr.reduce((s, l) => s + l.loanBalance, 0).toLocaleString()}</span>
          </div>
        )}
        {usd.length > 0 && (
          <div className="grid grid-cols-[1fr_auto_auto] gap-6 text-sm">
            <span className="text-gray-600">Total(USD) · {usd.length} account(s)</span>
            <span className="font-medium text-right min-w-[120px]">${usd.reduce((s, l) => s + l.loanCommitment, 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
            <span className="font-medium text-right min-w-[120px]">${usd.reduce((s, l) => s + l.loanBalance, 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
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

      {/* Loan Details modal */}
      <Dialog open={!!selected} onOpenChange={(open) => { if (!open) { setSelected(null); setEditMode(false) } }}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editMode ? "Edit Loan" : "Loan Details"}</DialogTitle>
          </DialogHeader>
          {draft && (
            <div className="space-y-3 py-2">
              <div className="grid grid-cols-[120px_1fr] items-center gap-3">
                <Label className="text-sm">Account Type <span className="text-red-500">•</span></Label>
                <Input value="Loan" disabled />
              </div>
              <div className="grid grid-cols-[120px_1fr] items-center gap-3">
                <Label className="text-sm">Bank <span className="text-red-500">•</span></Label>
                <Select value={draft.bank} onValueChange={(v) => setDraft({ ...draft, bank: v })} disabled={!editMode}>
                  <SelectTrigger><SelectValue placeholder="Select bank" /></SelectTrigger>
                  <SelectContent>
                    {allBanks.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-[120px_1fr] items-center gap-3">
                <Label className="text-sm">Account No. <span className="text-red-500">•</span></Label>
                <Input value={draft.accountNo} onChange={(e) => setDraft({ ...draft, accountNo: e.target.value })} disabled={!editMode} />
              </div>
              <div className="grid grid-cols-[120px_1fr] items-center gap-3">
                <Label className="text-sm">Loan Title</Label>
                <Input value={draft.loanTitle} onChange={(e) => setDraft({ ...draft, loanTitle: e.target.value })} disabled={!editMode} />
              </div>
              <div className="grid grid-cols-[120px_1fr] items-center gap-3">
                <Label className="text-sm">Account Category <span className="text-red-500">•</span></Label>
                <RadioGroup
                  value={draft.accountCategory}
                  onValueChange={(v) => setDraft({ ...draft, accountCategory: v as Loan["accountCategory"] })}
                  className="flex gap-4"
                  disabled={!editMode}
                >
                  <div className="flex items-center gap-2"><RadioGroupItem value="Lines of Credit" id="lc" /><Label htmlFor="lc" className="font-normal">Lines of Credit</Label></div>
                  <div className="flex items-center gap-2"><RadioGroupItem value="General" id="gen" /><Label htmlFor="gen" className="font-normal">General</Label></div>
                </RadioGroup>
              </div>
              <div className="grid grid-cols-[120px_1fr] items-center gap-3">
                <Label className="text-sm">Opening/Maturity Date <span className="text-red-500">•</span></Label>
                <div className="flex items-center gap-1">
                  <Input
                    type="date"
                    value={/^\d{2}-\d{2}-\d{4}$/.test(draft.openingDate) ? draft.openingDate.split("-").reverse().join("-") : ""}
                    onChange={(e) => {
                      if (!e.target.value) return
                      const [y, m, d] = e.target.value.split("-")
                      setDraft({ ...draft, openingDate: `${d}-${m}-${y}` })
                    }}
                    disabled={!editMode}
                    className="flex-1"
                  />
                  <span className="text-gray-400">~</span>
                  <Input
                    type="date"
                    value={/^\d{2}-\d{2}-\d{4}$/.test(draft.maturityDate) ? draft.maturityDate.split("-").reverse().join("-") : ""}
                    onChange={(e) => {
                      if (!e.target.value) return
                      const [y, m, d] = e.target.value.split("-")
                      setDraft({ ...draft, maturityDate: `${d}-${m}-${y}` })
                    }}
                    disabled={!editMode}
                    className="flex-1"
                  />
                </div>
              </div>
              <div className="grid grid-cols-[120px_1fr] items-center gap-3">
                <Label className="text-sm">Currency <span className="text-red-500">•</span></Label>
                <RadioGroup
                  value={draft.currency}
                  onValueChange={(v) => setDraft({ ...draft, currency: v as "USD" | "KHR" })}
                  className="flex gap-4"
                  disabled={!editMode}
                >
                  <div className="flex items-center gap-2"><RadioGroupItem value="KHR" id="k" /><Label htmlFor="k" className="font-normal">KHR</Label></div>
                  <div className="flex items-center gap-2"><RadioGroupItem value="USD" id="u" /><Label htmlFor="u" className="font-normal">USD</Label></div>
                </RadioGroup>
              </div>
              <div className="grid grid-cols-[120px_1fr] items-center gap-3">
                <Label className="text-sm">Loan Commitment <span className="text-red-500">•</span></Label>
                <Input type="number" value={draft.loanCommitment} onChange={(e) => setDraft({ ...draft, loanCommitment: parseFloat(e.target.value) || 0 })} disabled={!editMode} />
              </div>
              <div className="grid grid-cols-[120px_1fr] items-center gap-3">
                <Label className="text-sm">Loan Balance <span className="text-red-500">•</span></Label>
                <Input type="number" value={draft.loanBalance} onChange={(e) => setDraft({ ...draft, loanBalance: parseFloat(e.target.value) || 0 })} disabled={!editMode} />
              </div>
              <div className="grid grid-cols-[120px_1fr] items-center gap-3">
                <Label className="text-sm">Interest Rate</Label>
                <div className="flex items-center gap-2">
                  <Input type="number" step="0.01" value={draft.interestRate} onChange={(e) => setDraft({ ...draft, interestRate: parseFloat(e.target.value) || 0 })} disabled={!editMode} />
                  <span className="text-sm text-gray-500">%</span>
                </div>
              </div>
              <div className="grid grid-cols-[120px_1fr] items-center gap-3">
                <Label className="text-sm">Account Nickname</Label>
                <Input value={draft.accountNickname} onChange={(e) => setDraft({ ...draft, accountNickname: e.target.value })} disabled={!editMode} />
              </div>
            </div>
          )}
          <DialogFooter className="justify-between sm:justify-between">
            {editMode ? (
              <>
                <Button variant="outline" onClick={() => { setDraft(selected ? { ...selected } : null); setEditMode(false) }}><X className="h-4 w-4 mr-1" /> Cancel</Button>
                <Button className="bg-[#0069B9] hover:bg-[#0057A0]" onClick={saveEdit}>Save</Button>
              </>
            ) : (
              <>
                <Button variant="outline" className="text-red-600 border-red-200 hover:bg-red-50" onClick={deleteLoan}>
                  <Trash2 className="h-4 w-4 mr-1" /> Delete
                </Button>
                <Button className="bg-[#0069B9] hover:bg-[#0057A0]" onClick={() => setEditMode(true)}>
                  <Pencil className="h-4 w-4 mr-1" /> Edit
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add new — reuse shared NewBankAccountModal pre-set to Loan */}
      <NewBankAccountModal
        open={showAdd}
        onOpenChange={setShowAdd}
        initialType="Loan"
        onSaved={() => setTick((n) => n + 1)}
      />
    </div>
  )
}
