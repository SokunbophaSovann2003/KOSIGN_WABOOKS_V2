"use client"

import { ColumnDef } from "@tanstack/react-table"
import { Checkbox } from "@/components/ui/checkbox"

import { Button } from "@/components/ui/button"
import { ArrowUpDown, StickyNote, MapPin, Plus, Receipt, ReceiptText, Briefcase, FileText, ClipboardList } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useMemoStore } from "@/stores/memoStore"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import type { Contact } from "@/types/contact.types"
import { Badge } from "@/components/ui/badge"
import { format } from "date-fns"
import type { ViewSettingColumn } from "@/components/contacts/ViewSettingPanel"
import type { ContactColumnMeta } from "@/components/contacts/ContactsDataTable"
import type { TranslationKey } from "@/hooks/useTranslation"

interface ContactTableActions {
  onCommercialInvoice?: (contact: Contact) => void
  onTaxInvoice?: (contact: Contact) => void
  onNewBill?: (contact: Contact) => void
  onNewQuotation?: (contact: Contact) => void
  onNewPurchaseOrder?: (contact: Contact) => void
  onMemo?: (contact: Contact) => void
}

const TYPE_MAP: Record<string, string> = {
  taxable_person: "Taxable Person",
  non_taxable: "Non-Taxable Person",
  overseas_company: "Overseas Company",
}

function formatUpdate(dateStr?: string): string {
  if (!dateStr) return "—"
  try {
    const d = new Date(dateStr)
    const pad = (n: number) => String(n).padStart(2, "0")
    return `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
  } catch {
    return dateStr
  }
}

function LocationPopoverButton({ contact }: { contact: Contact }) {
  const parts = [
    contact.address.line1,
    contact.address.line2,
    contact.address.city,
    contact.address.country,
  ].filter(Boolean)
  const fullAddress = parts.join(", ")
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fullAddress)}`

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="h-[30px] w-7"
          onClick={(e) => e.stopPropagation()}
          aria-label="Location"
        >
          <MapPin className="h-3.5 w-3.5 text-gray-500" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        side="bottom"
        align="end"
        className="w-80 p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="text-sm text-gray-800 leading-relaxed">{fullAddress || "No address"}</p>
        <div className="flex items-center justify-between mt-3">
          <span className="text-xs text-gray-400">Update: {formatUpdate(contact.lastUpdate)}</span>
          <a
            href={mapUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm font-medium text-[#0069B9] hover:underline"
          >
            View Map
          </a>
        </div>
      </PopoverContent>
    </Popover>
  )
}

function MemoIconButton({
  contact,
  onMemo,
}: {
  contact: Contact
  onMemo?: (contact: Contact) => void
}) {
  const count = useMemoStore((s) => s.memos[contact.id]?.length ?? 0)
  return (
    <Button
      variant="ghost"
      size="icon"
      className="h-[30px] w-7 relative"
      onClick={(e) => {
        e.stopPropagation()
        onMemo?.(contact)
      }}
      aria-label="Memo"
    >
      <StickyNote className={count > 0 ? "h-3.5 w-3.5 text-pink-500" : "h-3.5 w-3.5 text-gray-400"} />
      {count > 0 && (
        <span className="absolute -top-0.5 -right-0.5 h-3.5 min-w-[14px] rounded-full bg-pink-500 px-1 text-[9px] font-medium text-white flex items-center justify-center">
          {count}
        </span>
      )}
    </Button>
  )
}

function formatDateCell(dateStr?: string) {
  if (!dateStr) return "-"
  try {
    return format(new Date(dateStr), "dd-MM-yyyy")
  } catch {
    return dateStr
  }
}

/** V1-style sort header: text + tiny up/down arrows */
function SortHeader({
  column,
  label,
}: {
  column: import("@tanstack/react-table").Column<Contact, unknown>
  label: string
}) {
  return (
    <button
      type="button"
      className="inline-flex items-center gap-1 text-xs font-bold text-gray-700 hover:text-gray-900"
      onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
    >
      {label}
      <ArrowUpDown className="h-3 w-3 text-gray-400" />
    </button>
  )
}

/** All configurable columns keyed by View Setting id */
function getConfigurableColumnDefs(t?: (key: TranslationKey) => string): Record<string, ColumnDef<Contact>> {
  return {
    companyName: {
      id: "companyName",
      accessorKey: "companyNameEn",
      header: ({ column }) => (
        <SortHeader column={column} label={t ? t("contacts.columns.companyName") : "Company Name"} />
      ),
      cell: ({ row }) => (
        <div className="text-xs text-gray-800 truncate max-w-[200px]" title={row.original.companyNameEn}>
          {row.original.companyNameEn}
        </div>
      ),
      meta: {
        minWidth: "160px",
        sticky: "left",
        stickyOffset: "40px",
      } satisfies ContactColumnMeta,
    },
    displayName: {
      id: "displayName",
      accessorKey: "displayName",
      header: ({ column }) => (
        <SortHeader column={column} label={t ? t("contacts.columns.name") : "Name"} />
      ),
      cell: ({ row }) => (
        <span className="text-xs text-gray-800">{row.original.displayName}</span>
      ),
      meta: { minWidth: "110px" } satisfies ContactColumnMeta,
    },
    taxId: {
      id: "taxId",
      accessorKey: "taxId",
      header: ({ column }) => (
        <SortHeader column={column} label={t ? t("contacts.columns.taxId") : "Tax ID"} />
      ),
      cell: ({ row }) => (
        <span className="text-xs text-gray-600 font-mono">{row.original.taxId || "-"}</span>
      ),
      meta: { minWidth: "115px" } satisfies ContactColumnMeta,
    },
    representative: {
      id: "representative",
      accessorKey: "representative",
      header: ({ column }) => (
        <SortHeader column={column} label={t ? t("contacts.columns.representative") : "Representative"} />
      ),
      cell: ({ row }) => (
        <span className="text-xs text-gray-600">
          {row.original.representative.nameEn || row.original.representative.nameKh || "-"}
        </span>
      ),
      meta: { minWidth: "105px" } satisfies ContactColumnMeta,
    },
    tel: {
      id: "tel",
      accessorKey: "tel",
      header: ({ column }) => (
        <SortHeader column={column} label={t ? t("contacts.columns.tel") : "TEL"} />
      ),
      cell: ({ row }) => (
        <span className="text-xs text-gray-600">
          {row.original.tel.code} {row.original.tel.number}
        </span>
      ),
      meta: { minWidth: "110px" } satisfies ContactColumnMeta,
    },
    picInfo: {
      id: "picInfo",
      header: ({ column }) => (
        <SortHeader column={column} label={t ? t("contacts.columns.picInfo") : "PIC Info"} />
      ),
      cell: ({ row }) => (
        <span className="text-xs text-gray-700">{row.original.picName || "-"}</span>
      ),
      meta: { minWidth: "120px" } satisfies ContactColumnMeta,
    },
    lastUpdate: {
      id: "lastUpdate",
      accessorKey: "lastUpdate",
      header: ({ column }) => (
        <SortHeader column={column} label={t ? t("contacts.columns.lastUpdate") : "Last Update"} />
      ),
      cell: ({ row }) => (
        <span className="text-xs text-gray-600">{formatDateCell(row.original.lastUpdate)}</span>
      ),
      meta: { minWidth: "90px" } satisfies ContactColumnMeta,
    },
    registerDate: {
      id: "registerDate",
      accessorKey: "registeredDate",
      header: ({ column }) => (
        <SortHeader column={column} label={t ? t("contacts.columns.registerDate") : "Register Date"} />
      ),
      cell: ({ row }) => (
        <span className="text-xs text-gray-600">{formatDateCell(row.original.registeredDate)}</span>
      ),
      meta: { minWidth: "90px" } satisfies ContactColumnMeta,
    },
    typeOfSupplier: {
      id: "typeOfSupplier",
      accessorKey: "typeOfSupplier",
      header: ({ column }) => (
        <SortHeader column={column} label={t ? t("contacts.columns.typeOfSupplier") : "Type of Supplier"} />
      ),
      cell: ({ row }) => (
        <span className="text-xs text-gray-600">
          {TYPE_MAP[row.original.typeOfSupplier] || row.original.typeOfSupplier}
        </span>
      ),
      meta: { minWidth: "130px" } satisfies ContactColumnMeta,
    },
    email: {
      id: "email",
      accessorKey: "email",
      header: ({ column }) => (
        <SortHeader column={column} label={t ? t("contacts.columns.email") : "Email"} />
      ),
      cell: ({ row }) => (
        <div className="text-xs text-gray-600 truncate max-w-[180px]" title={row.original.email}>
          {row.original.email || "-"}
        </div>
      ),
      meta: { minWidth: "140px" } satisfies ContactColumnMeta,
    },
  }
}

/** Fixed columns that are always visible */
function getFixedColumns(
  actions?: ContactTableActions,
  t?: (key: TranslationKey) => string,
  options?: { hideNewActions?: boolean }
): {
  selectCol: ColumnDef<Contact>
  alwaysVisibleCols: ColumnDef<Contact>[]
  actionsCol: ColumnDef<Contact>
} {
  const selectCol: ColumnDef<Contact> = {
    id: "select",
    header: ({ table }) => (
      <Checkbox
        checked={
          table.getIsAllPageRowsSelected() ||
          (table.getIsSomePageRowsSelected() && "indeterminate")
        }
        onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
        aria-label="Select all"
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        onCheckedChange={(value) => row.toggleSelected(!!value)}
        aria-label="Select row"
        onClick={(e) => e.stopPropagation()}
      />
    ),
    enableSorting: false,
    enableHiding: false,
    size: 40,
    meta: {
      minWidth: "40px",
      sticky: "left",
      stickyOffset: "0px",
    } satisfies ContactColumnMeta,
  }

  const alwaysVisibleCols: ColumnDef<Contact>[] = []

  const actionsCol: ColumnDef<Contact> = {
    id: "actions",
    header: "",
    cell: ({ row }) => (
      <div className="flex items-center justify-end gap-0.5">
        <MemoIconButton contact={row.original} onMemo={actions?.onMemo} />
        <LocationPopoverButton contact={row.original} />
        {!options?.hideNewActions && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                onClick={(e) => e.stopPropagation()}
                aria-label="New transaction"
                className="h-5 w-5 inline-flex items-center justify-center rounded-full bg-[#0069B9] text-white hover:bg-[#0057A0] transition-colors"
              >
                <Plus className="h-3 w-3" strokeWidth={3} />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuItem
                onClick={(e) => { e.stopPropagation(); actions?.onCommercialInvoice?.(row.original) }}
              >
                <Receipt className="mr-2 h-4 w-4 text-gray-500" /> Commercial Invoice
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={(e) => { e.stopPropagation(); actions?.onTaxInvoice?.(row.original) }}
              >
                <ReceiptText className="mr-2 h-4 w-4 text-gray-500" /> Tax Invoice
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={(e) => { e.stopPropagation(); actions?.onNewBill?.(row.original) }}
              >
                <Briefcase className="mr-2 h-4 w-4 text-gray-500" /> New Bill
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={(e) => { e.stopPropagation(); actions?.onNewQuotation?.(row.original) }}
              >
                <FileText className="mr-2 h-4 w-4 text-gray-500" /> New Quotation
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={(e) => { e.stopPropagation(); actions?.onNewPurchaseOrder?.(row.original) }}
              >
                <ClipboardList className="mr-2 h-4 w-4 text-gray-500" /> New Purchase Order
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
    ),
    enableSorting: false,
    enableHiding: false,
    meta: {
      minWidth: "100px",
      sticky: "right",
      stickyOffset: "0px",
    } satisfies ContactColumnMeta,
  }

  return { selectCol, alwaysVisibleCols, actionsCol }
}

/**
 * Build columns based on view setting preferences.
 * Order: select → configurable (in view setting order, filtered by visible) → always-visible → actions
 */
export function getContactColumns(
  actions?: ContactTableActions,
  viewColumns?: ViewSettingColumn[],
  t?: (key: TranslationKey) => string,
  options?: { hideNewActions?: boolean }
): ColumnDef<Contact>[] {
  const allConfigurable = getConfigurableColumnDefs(t)
  const { selectCol, alwaysVisibleCols, actionsCol } = getFixedColumns(actions, t, options)

  const visibleConfigurable: ColumnDef<Contact>[] = (viewColumns || [])
    .filter((vc) => vc.visible && allConfigurable[vc.id])
    .map((vc) => allConfigurable[vc.id])

  return [selectCol, ...visibleConfigurable, ...alwaysVisibleCols, actionsCol]
}

// Backward compatibility
export const contactColumns = getContactColumns()
