"use client"

import { ColumnDef } from "@tanstack/react-table"
import type { CashBookEntry } from "@/types/cashBook.types"
import type { TranslationKey } from "@/hooks/useTranslation"
import { formatDate, formatCurrency } from "@/lib/utils"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Pencil, Trash2, Lock } from "lucide-react"
import {
  Tooltip, TooltipContent, TooltipProvider, TooltipTrigger,
} from "@/components/ui/tooltip"

interface CashBookColumnOptions {
  onEdit?: (entry: CashBookEntry) => void
  onDelete?: (entry: CashBookEntry) => void
}

export function getCashBookColumns(
  currency: "KHR" | "USD",
  t?: (key: TranslationKey) => string,
  options: CashBookColumnOptions = {},
): ColumnDef<CashBookEntry>[] {
  return [
    {
      id: "select",
      header: ({ table }) => (
        <Checkbox
          checked={table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && "indeterminate")}
          onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
          aria-label="Select all"
        />
      ),
      cell: ({ row }) => {
        const e = row.original
        if (e.entryType === "opening_balance" || e.entryType === "closing_balance") return null
        return (
          <Checkbox
            checked={row.getIsSelected()}
            onCheckedChange={(value) => row.toggleSelected(!!value)}
            aria-label="Select row"
            onClick={(ev) => ev.stopPropagation()}
          />
        )
      },
      enableSorting: false,
      enableHiding: false,
      size: 40,
      meta: { minWidth: "40px", sticky: "left", stickyOffset: "0px" },
    },
    {
      accessorKey: "date",
      header: t ? t("cashBook.columns.date") : "Date",
      cell: ({ row }) => {
        const e = row.original
        return <span className="text-sm">{e.date ? formatDate(e.date) : ""}</span>
      },
      meta: { minWidth: "110px", sticky: "left", stickyOffset: "40px" },
    },
    {
      accessorKey: "referenceNo",
      header: t ? t("cashBook.columns.referenceNo") : "Reference",
      cell: ({ row }) => {
        const e = row.original
        // Auto-generated entries show source-doc number (e.g. IV20260429002, BL-20260401001)
        const display = e.sourceLabel?.replace(/^Invoice\s+|^Bill\s+/, "") || e.referenceNo || ""
        return (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="text-sm font-mono text-[#0069B9] cursor-default">{display}</span>
              </TooltipTrigger>
              {e.sourceLabel && (
                <TooltipContent side="top" className="text-xs">
                  Internal id: {e.referenceNo}
                </TooltipContent>
              )}
            </Tooltip>
          </TooltipProvider>
        )
      },
      meta: { minWidth: "150px" },
    },
    {
      accessorKey: "description",
      header: t ? t("cashBook.columns.description") : "Description",
      cell: ({ row }) => (
        <div>
          <span className={cn(
            "text-sm",
            row.original.entryType === "opening_balance" && "font-semibold text-blue-500",
            row.original.entryType === "closing_balance" && "font-semibold text-red-500",
          )}>
            {row.original.description}
          </span>
          {row.original.contactName && (
            <span className="block text-xs text-gray-400">{row.original.contactName}</span>
          )}
          {row.original.sourceLabel && (
            <span className="inline-block mt-1 text-[10px] px-1.5 py-0.5 rounded bg-blue-50 text-blue-600 border border-blue-100">
              {row.original.sourceLabel}
            </span>
          )}
          {row.original.attachedExpense && (
            <span className="inline-block mt-1 ml-1 text-[10px] px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-100">
              {row.original.attachedExpense.kind === "receipt" ? "Receipt" : "Bill"} {row.original.attachedExpense.documentNo}
            </span>
          )}
          {row.original.attachments && row.original.attachments.length > 0 && (
            <span className="inline-block mt-1 ml-1 text-[10px] px-1.5 py-0.5 rounded bg-gray-100 text-gray-600 border border-gray-200">
              📎 {row.original.attachments.length}
            </span>
          )}
        </div>
      ),
      meta: { minWidth: "200px", noWrap: false },
    },
    {
      accessorKey: "purposeAccount",
      header: t ? t("cashBook.columns.purposeAccount") : "Purpose/Account",
      cell: ({ row }) => {
        const e = row.original
        const text = e.purposeAccount || "-"
        return <span className="text-sm text-gray-500">{text}</span>
      },
      meta: { minWidth: "150px" },
    },
    {
      accessorKey: "debit",
      header: t ? t("cashBook.columns.debit") : "Debit",
      cell: ({ row }) => {
        if (row.original.entryType === "opening_balance" || row.original.entryType === "closing_balance") return null
        return row.original.debit > 0 ? (
          <span className="text-sm text-red-600 font-medium">
            {formatCurrency(row.original.debit, currency)}
          </span>
        ) : null
      },
      meta: { minWidth: "120px" },
    },
    {
      accessorKey: "credit",
      header: t ? t("cashBook.columns.credit") : "Credit",
      cell: ({ row }) => {
        if (row.original.entryType === "opening_balance" || row.original.entryType === "closing_balance") return null
        return row.original.credit > 0 ? (
          <span className="text-sm text-green-600 font-medium">
            {formatCurrency(row.original.credit, currency)}
          </span>
        ) : null
      },
      meta: { minWidth: "120px" },
    },
    {
      accessorKey: "balance",
      header: t ? t("cashBook.columns.balance") : "Balance",
      cell: ({ row }) => (
        <span className={cn(
          "text-sm font-semibold",
          row.original.entryType === "opening_balance" && "text-blue-500",
          row.original.entryType === "closing_balance" && "text-red-500",
          row.original.entryType !== "opening_balance" && row.original.entryType !== "closing_balance" && "text-gray-800",
        )}>
          {formatCurrency(row.original.balance, currency)}
        </span>
      ),
      meta: { minWidth: "130px" },
    },
    {
      accessorKey: "author",
      header: "Author",
      cell: ({ row }) => {
        const e = row.original
        if (e.entryType === "opening_balance" || e.entryType === "closing_balance") return null
        return (
          <span className="text-sm text-gray-600 truncate inline-block max-w-[180px]" title={e.author}>
            {e.author || "—"}
          </span>
        )
      },
      meta: { minWidth: "150px" },
    },
    {
      accessorKey: "lastModifiedAt",
      header: "Last modified",
      cell: ({ row }) => {
        const e = row.original
        if (e.entryType === "opening_balance" || e.entryType === "closing_balance") return null
        const ts = e.lastModifiedAt ?? e.createdAt
        const by = e.lastModifiedBy ?? e.author
        if (!ts) return <span className="text-xs text-gray-400">—</span>
        const d = new Date(ts)
        const formatted = `${String(d.getDate()).padStart(2, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${d.getFullYear()} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}:${String(d.getSeconds()).padStart(2, "0")}`
        return (
          <div className="text-xs text-gray-600">
            <div>{formatted}</div>
            <div className="text-gray-400 truncate max-w-[180px]" title={by}>{by || "—"}</div>
          </div>
        )
      },
      meta: { minWidth: "170px" },
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => {
        const e = row.original
        if (e.entryType === "opening_balance" || e.entryType === "closing_balance") return null

        // Auto-generated entries (linked to invoices/bills) are read-only —
        // edit the source doc instead. Show a lock icon with tooltip.
        if (e.sourceRef) {
          return (
            <div className="flex items-center justify-end">
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span className="inline-flex h-7 w-7 items-center justify-center text-gray-400">
                      <Lock className="h-3.5 w-3.5" />
                    </span>
                  </TooltipTrigger>
                  <TooltipContent side="left" className="text-xs max-w-[240px]">
                    Linked to {e.sourceLabel || "source document"}. Edit the source to modify this entry.
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
          )
        }

        return (
          <div className="flex items-center gap-1 justify-end">
            {options.onEdit && (
              <Button
                variant="ghost"
                size="icon"
                className="h-[30px] w-7"
                onClick={(ev) => { ev.stopPropagation(); options.onEdit?.(e) }}
                aria-label="Edit entry"
              >
                <Pencil className="h-3.5 w-3.5" />
              </Button>
            )}
            {options.onDelete && (
              <Button
                variant="ghost"
                size="icon"
                className="h-[30px] w-7 text-red-500 hover:text-red-600"
                onClick={(ev) => { ev.stopPropagation(); options.onDelete?.(e) }}
                aria-label="Delete entry"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        )
      },
      meta: { minWidth: "80px" },
    },
  ]
}
