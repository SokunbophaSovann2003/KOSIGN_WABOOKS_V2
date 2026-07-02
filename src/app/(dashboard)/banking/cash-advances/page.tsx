"use client"

import { useState, useMemo } from "react"
import Link from "next/link"
import { useTranslation } from "@/hooks/useTranslation"
import { PageHeader } from "@/components/layout/PageHeader"
import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { AssigneeDropdown } from "@/components/shared/AssigneeDropdown"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Plus, ChevronRight, FileSpreadsheet, Printer, MoreVertical, Users, Pencil, Trash2 } from "lucide-react"
import { useCashAdvancesStore } from "@/stores/cashAdvancesStore"
import { useConfirmStore } from "@/stores/confirmStore"
import { CashAdvanceLedgerDialog } from "@/components/cash-advances/CashAdvanceLedgerDialog"
import { UserManagementDialog } from "@/components/cash-advances/UserManagementDialog"
import type { CashAdvanceLedger } from "@/types/cashAdvances.types"
import { cn, formatCurrency } from "@/lib/utils"
import { exportToExcel } from "@/lib/export-excel"
import { printTable } from "@/lib/print-table"
import { format } from "date-fns"

export default function CashAdvancesPage() {
  const { t } = useTranslation()
  const allLedgers = useCashAdvancesStore((s) => s.ledgers)
  const deleteLedger = useCashAdvancesStore((s) => s.deleteLedger)
  const showConfirm = useConfirmStore((s) => s.show)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingLedger, setEditingLedger] = useState<CashAdvanceLedger | null>(null)
  const [statusFilter, setStatusFilter] = useState<"active" | "all" | "inactive">("active")
  const [userMgmtLedger, setUserMgmtLedger] = useState<CashAdvanceLedger | null>(null)

  const ledgers = useMemo(() => {
    if (statusFilter === "all") return allLedgers
    if (statusFilter === "inactive") return allLedgers.filter((l) => !l.isActive)
    return allLedgers.filter((l) => l.isActive)
  }, [allLedgers, statusFilter])

  const activeCount = allLedgers.filter((l) => l.isActive).length
  const inactiveCount = allLedgers.length - activeCount

  const handleExport = () => {
    const rows = ledgers.map((l, idx) => ({
      "No.": idx + 1,
      "Name": l.name,
      "Bank Account": l.bankAccount || "",
      "Payment Method": l.paymentMethod || "",
      "Currency": l.currency,
      "Balance": l.balance,
      "Assignees": l.assignees.join(", "),
    }))
    exportToExcel(rows, `cash_advances_export_${format(new Date(), "dd-MM-yyyy")}.xlsx`, "Cash Advances")
  }

  const handlePrint = () => {
    printTable("Cash Advances")
  }

  return (
    <div>
      <PageHeader
        title={t("cashAdvances.title")}
        className="border-b border-gray-200 pb-4 mb-4"
        action={
          <>
            <Button variant="ghost" size="icon" onClick={handleExport} title="Excel" className="text-[#107C41] hover:text-[#107C41] hover:bg-[#107C41]/10">
              <FileSpreadsheet className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={handlePrint} title="Print" className="text-[#494949] hover:text-[#0069B9] hover:bg-transparent">
              <Printer className="h-4 w-4" />
            </Button>
            <div className="h-5 w-px bg-gray-200 mx-1" />
            <Button
              size="sm"
              className="w-24 bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white"
              onClick={() => setDialogOpen(true)}
            >
              <Plus className="h-4 w-4 mr-1" /> {t("cashAdvances.newLedger")}
            </Button>
          </>
        }
      />

      <div className="flex items-center justify-between mb-4">
        <Tabs value={statusFilter} onValueChange={(v) => setStatusFilter(v as "active" | "all" | "inactive")}>
          <TabsList>
            <TabsTrigger value="active">Active ({activeCount})</TabsTrigger>
            <TabsTrigger value="inactive">Inactive ({inactiveCount})</TabsTrigger>
            <TabsTrigger value="all">All ({allLedgers.length})</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <div className="space-y-3">
        {ledgers.length === 0 ? (
          <div className="bg-white border rounded-lg py-16 text-center text-sm text-gray-400">
            No ledgers yet. Click <span className="font-medium text-gray-600">New Ledger</span> to create one.
          </div>
        ) : ledgers.map((l) => (
          <Link key={l.id} href={`/banking/cash-advances/${l.id}`} className="block">
            <div className="bg-white rounded-lg border hover:shadow-xs transition-shadow flex overflow-hidden">
              <div className="w-1.5 shrink-0" style={{ backgroundColor: l.colorBar }} />
              <div className="flex-1 px-4 py-3 flex items-center justify-between">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-gray-800 truncate">{l.name}</p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {l.bankAccount || t("cashAdvances.noBankAccount")} &middot; {l.paymentMethod || t("cashAdvances.noPaymentMethod")}
                    </p>
                  </div>
                  <AssigneeDropdown assignees={l.assignees} size="sm" preventParentClick />
                </div>
                <div className="flex items-center gap-6 shrink-0">
                  {l.lastTxDate && (
                    <div className="text-right">
                      <p className={cn("text-xs", l.lastTxType === "Credit" ? "text-green-600" : "text-red-600")}>
                        {l.lastTxType === "Credit" ? "+" : "-"}{formatCurrency(l.lastTxAmount, l.currency)}
                      </p>
                      <p className="text-[10px] text-gray-400">{l.lastTxDate}</p>
                    </div>
                  )}
                  <div className="text-right min-w-[100px]">
                    <p className={cn("text-sm font-bold", l.balance < 0 ? "text-red-600" : l.balance > 0 ? "text-green-600" : "text-gray-400")}>
                      {formatCurrency(l.balance, l.currency)}
                    </p>
                    <p className="text-[10px] text-gray-400">{l.currency}</p>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild onClick={(e) => e.preventDefault()}>
                      <button
                        type="button"
                        onClick={(e) => e.preventDefault()}
                        className="inline-flex items-center justify-center h-[30px] w-7 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600"
                        aria-label="Ledger actions"
                      >
                        <MoreVertical className="h-4 w-4" />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
                      <DropdownMenuItem
                        onSelect={(e) => { e.preventDefault(); setUserMgmtLedger(l) }}
                      >
                        <Users className="h-3.5 w-3.5 mr-2" /> User Management
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onSelect={(e) => { e.preventDefault(); setEditingLedger(l); setDialogOpen(true) }}
                      >
                        <Pencil className="h-3.5 w-3.5 mr-2" /> Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="text-red-600 focus:text-red-600"
                        onSelect={async (e) => {
                          e.preventDefault()
                          const ok = await showConfirm(
                            `Are you sure you want to delete "${l.name}"? This action cannot be undone.`,
                            "Delete Ledger",
                          )
                          if (ok) deleteLedger(l.id)
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5 mr-2" /> Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                  <ChevronRight className="h-4 w-4 text-gray-300" />
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>

      <CashAdvanceLedgerDialog
        open={dialogOpen}
        onOpenChange={(o) => { setDialogOpen(o); if (!o) setEditingLedger(null) }}
        editing={editingLedger}
      />
      {userMgmtLedger && (
        <UserManagementDialog
          open={!!userMgmtLedger}
          onOpenChange={(o) => { if (!o) setUserMgmtLedger(null) }}
          ledger={userMgmtLedger}
        />
      )}
    </div>
  )
}
