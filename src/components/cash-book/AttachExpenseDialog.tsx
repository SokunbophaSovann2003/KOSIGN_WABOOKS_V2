"use client"

import { useMemo, useState } from "react"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Search } from "lucide-react"
import { mockReceipts } from "@/lib/mockData/receipts.mock"
import { mockBills } from "@/lib/mockData/bills.mock"
import { formatCurrency } from "@/lib/utils"
import { cn } from "@/lib/utils"
import type { Currency } from "@/types/common"
import { subDays, parse, isAfter } from "date-fns"

export type AttachedExpenseSelection = {
  kind: "receipt" | "bill"
  id: string
  documentNo: string
  date: string
  contactName: string
  amount: number
  currency: Currency
  purposeAccount: string
  description: string
}

type TypeFilter = "all" | "receipt" | "bill"
type DateFilter = "30" | "60" | "90" | "all"

interface UnifiedRow {
  kind: "receipt" | "bill"
  id: string
  documentNo: string
  date: string
  contactName: string
  amount: number
  currency: Currency
  purposeAccount: string
  description: string
  projectSite: string
  user: string
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  currency: Currency
  onSelect: (expense: AttachedExpenseSelection) => void
  restrictTo?: "receipt" | "bill"
}

function parseDate(dateStr: string): Date | null {
  try {
    return parse(dateStr, "dd-MM-yyyy", new Date())
  } catch {
    return null
  }
}

export function AttachExpenseDialog({ open, onOpenChange, currency, onSelect, restrictTo }: Props) {
  const [typeFilter, setTypeFilter] = useState<TypeFilter>(restrictTo ?? "all")
  const [dateFilter, setDateFilter] = useState<DateFilter>("30")
  const [search, setSearch] = useState("")
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const allRows = useMemo<UnifiedRow[]>(() => {
    const receipts: UnifiedRow[] = mockReceipts
      .filter((r) => r.currency === currency)
      .map((r) => ({
        kind: "receipt",
        id: r.id,
        documentNo: r.receiptNo,
        date: r.date,
        contactName: r.name,
        amount: r.amount,
        currency: r.currency,
        purposeAccount: r.purposeAccount || "",
        description: r.description || "",
        projectSite: r.projectSite || "",
        user: r.requestedBy || "",
      }))

    const bills: UnifiedRow[] = mockBills
      .filter((b) => b.currency === currency)
      .map((b) => ({
        kind: "bill",
        id: b.id,
        documentNo: b.billNo,
        date: b.date,
        contactName: b.name,
        amount: b.total,
        currency: b.currency,
        purposeAccount: b.purposeAccount || "",
        description: b.description || "",
        projectSite: b.projectSite || "",
        user: "",
      }))

    return [...receipts, ...bills].sort((a, b) => {
      const da = parseDate(a.date)
      const db = parseDate(b.date)
      if (!da || !db) return 0
      return db.getTime() - da.getTime()
    })
  }, [currency])

  const filtered = useMemo(() => {
    const cutoff = dateFilter !== "all" ? subDays(new Date(), parseInt(dateFilter)) : null
    const q = search.toLowerCase()
    return allRows.filter((row) => {
      if (typeFilter !== "all" && row.kind !== typeFilter) return false
      if (cutoff) {
        const d = parseDate(row.date)
        if (!d || !isAfter(d, cutoff)) return false
      }
      if (q) {
        return (
          row.documentNo.toLowerCase().includes(q) ||
          row.contactName.toLowerCase().includes(q) ||
          row.purposeAccount.toLowerCase().includes(q) ||
          row.description.toLowerCase().includes(q)
        )
      }
      return true
    })
  }, [allRows, typeFilter, dateFilter, search])

  const handleOk = () => {
    const row = filtered.find((r) => r.id === selectedId)
    if (!row) return
    onSelect({
      kind: row.kind,
      id: row.id,
      documentNo: row.documentNo,
      date: row.date,
      contactName: row.contactName,
      amount: row.amount,
      currency: row.currency,
      purposeAccount: row.purposeAccount,
      description: row.description,
    })
    setSelectedId(null)
    onOpenChange(false)
  }

  const handleCancel = () => {
    setSelectedId(null)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) handleCancel() }}>
      <DialogContent className="max-w-6xl max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Attach from Expenses</DialogTitle>
        </DialogHeader>

        {/* Filter bar */}
        <div className="flex items-center gap-2">
          {!restrictTo && (
            <Select value={typeFilter} onValueChange={(v) => setTypeFilter(v as TypeFilter)}>
              <SelectTrigger className="w-[120px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="receipt">Receipts</SelectItem>
                <SelectItem value="bill">Bills</SelectItem>
              </SelectContent>
            </Select>
          )}

          <Select value={dateFilter} onValueChange={(v) => setDateFilter(v as DateFilter)}>
            <SelectTrigger className="w-[140px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="30">Last 30 days</SelectItem>
              <SelectItem value="60">Last 60 days</SelectItem>
              <SelectItem value="90">Last 90 days</SelectItem>
              <SelectItem value="all">All time</SelectItem>
            </SelectContent>
          </Select>

          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              className="pl-9"
              placeholder="Search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {/* Table */}
        <div className="border rounded-md overflow-y-auto flex-1">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50">
                <TableHead className="whitespace-nowrap">Date</TableHead>
                <TableHead>Contacts</TableHead>
                <TableHead className="text-right whitespace-nowrap">Amount</TableHead>
                <TableHead>User</TableHead>
                <TableHead>Purpose/Account</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Project/Site</TableHead>
                <TableHead>Reference</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center text-gray-400">
                    <div className="flex items-center justify-center h-[200px]">No matching records.</div>
                  </TableCell>
                </TableRow>
              ) : filtered.map((row) => {
                const isSelected = selectedId === row.id
                return (
                  <TableRow
                    key={`${row.kind}-${row.id}`}
                    className={cn("cursor-pointer", isSelected ? "bg-blue-50 hover:bg-blue-50" : "hover:bg-gray-50")}
                    onClick={() => setSelectedId(isSelected ? null : row.id)}
                  >
                    <TableCell className="text-sm whitespace-nowrap">{row.date}</TableCell>
                    <TableCell className="text-sm">{row.contactName}</TableCell>
                    <TableCell className="text-sm text-right whitespace-nowrap font-medium">
                      {formatCurrency(row.amount, row.currency)}
                    </TableCell>
                    <TableCell className="text-sm">{row.user || "—"}</TableCell>
                    <TableCell className="text-sm">{row.purposeAccount || "—"}</TableCell>
                    <TableCell className="text-sm">{row.description || "—"}</TableCell>
                    <TableCell className="text-sm">{row.projectSite || "—"}</TableCell>
                    <TableCell className="font-mono text-sm text-blue-600 whitespace-nowrap">{row.documentNo}</TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleCancel}>Cancel</Button>
          <Button
            className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white"
            onClick={handleOk}
            disabled={!selectedId}
          >
            OK
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
