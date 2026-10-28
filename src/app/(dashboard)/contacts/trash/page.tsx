"use client"

import { useState, useCallback, useMemo } from "react"
import { useRouter } from "next/navigation"
import { ContactsDataTable } from "@/components/contacts/ContactsDataTable"
import { SearchInput } from "@/components/shared/SearchInput"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, RotateCcw, FileSpreadsheet, Printer } from "lucide-react"
import { getContactColumns } from "@/components/contacts/ContactTable"
import { useConfirmStore } from "@/stores/confirmStore"
import { getContacts, restoreContact } from "@/lib/api/contacts"
import { format } from "date-fns"
import { exportContactsToExcel } from "@/lib/export-excel"
import { printContactsTable } from "@/lib/print-table"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useTranslation } from "@/hooks/useTranslation"
import { toast } from "sonner"
import {
  ViewSettingPanel,
  loadViewSetting,
  type ViewSettingColumn,
} from "@/components/contacts/ViewSettingPanel"

export default function TrashPage() {
  const { t } = useTranslation()
  const router = useRouter()
  const queryClient = useQueryClient()
  const showConfirm = useConfirmStore((s) => s.show)
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(15)
  const [rowSelection, setRowSelection] = useState<Record<string, boolean>>({})
  const [viewColumns, setViewColumns] = useState<ViewSettingColumn[]>(() => loadViewSetting())

  const { data, isLoading } = useQuery({
    queryKey: ["contacts", { isDeleted: true, page, pageSize, search }],
    queryFn: () => getContacts({ isDeleted: true, page, pageSize, search }),
  })

  const trashed = useMemo(() => data?.data || [], [data?.data])
  const totalItems = data?.total || 0
  const selectedCount = Object.keys(rowSelection).filter((k) => rowSelection[k]).length
  const hasSelection = selectedCount > 0

  const selectedContacts = useMemo(() => {
    return trashed.filter((_, idx) => rowSelection[String(idx)])
  }, [trashed, rowSelection])

  const handleSearch = useCallback((value: string) => {
    setSearch(value)
    setPage(1)
  }, [])

  const handleExport = useCallback(async () => {
    const all = await getContacts({ page: 1, pageSize: 100000, search, isDeleted: true })
    if (all.data.length === 0) {
      toast.error("No contacts to export")
      return
    }
    const fileName = `Trash_${format(new Date(), "ddMMyyyy")}.xlsx`
    exportContactsToExcel(all.data, fileName)
  }, [search])

  const handlePrint = useCallback(async () => {
    const all = await getContacts({ page: 1, pageSize: 100000, search, isDeleted: true })
    if (all.data.length === 0) {
      toast.error("No contacts to print")
      return
    }
    const visibleColumnIds = viewColumns.filter((c) => c.visible).map((c) => c.id) as Parameters<typeof printContactsTable>[3]
    printContactsTable(all.data, "Trash", undefined, visibleColumnIds)
  }, [search, viewColumns])

  const handleBulkRestore = useCallback(async () => {
    if (selectedContacts.length === 0) return
    const message = selectedContacts.length === 1
      ? `Would you like to restore "${selectedContacts[0].displayName}"?`
      : `Would you like to restore ${selectedContacts.length} contact(s)?`
    const confirmed = await showConfirm(message)
    if (!confirmed) return
    await Promise.all(selectedContacts.map((c) => restoreContact(c.id)))
    await queryClient.invalidateQueries({ queryKey: ["contacts"] })
    setRowSelection({})
    toast.success(`${selectedContacts.length} contact(s) restored to Contacts Inquiry`)
  }, [showConfirm, selectedContacts, queryClient])

  // Reuse the same column definitions as the Contacts list, but hide the blue + dropdown
  const columns = useMemo(
    () => getContactColumns({}, viewColumns, t, { hideNewActions: true }),
    [viewColumns, t]
  )

  return (
    <div>
      {/* Title row */}
      <div className="flex items-start justify-between gap-3 flex-wrap pb-3 mb-3 border-b border-gray-200">
        <div>
          <h1 className="text-[20px] font-bold text-gray-800 leading-tight">
            Trash
          </h1>
        </div>
        <div className="flex items-center gap-1.5">
          <ViewSettingPanel columns={viewColumns} onApply={setViewColumns} />
          <Button variant="outline" size="icon" className="h-[30px] w-8" onClick={handleExport} title={t("contacts.export")}>
            <FileSpreadsheet className="h-4 w-4 text-[#107C41]" />
          </Button>
          <Button variant="outline" size="icon" className="h-[30px] w-8" onClick={handlePrint} title={t("contacts.print")}>
            <Printer className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Toolbar row: Restore (disabled until selection) + search */}
      <div className="flex items-center justify-between mb-3 gap-3 flex-wrap py-1.5 px-1">
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            disabled={!hasSelection}
            onClick={handleBulkRestore}
            className="h-[30px] px-2 text-xs text-[#0069B9] hover:text-[#0057A0] hover:bg-blue-50 disabled:text-gray-400"
          >
            <RotateCcw className="h-3.5 w-3.5 mr-1" /> Restore
          </Button>
          {hasSelection && (
            <span className="ml-2 text-xs text-gray-500">
              {selectedCount} {t("common.selected")}
            </span>
          )}
        </div>
        <SearchInput
          placeholder={t("contacts.search")}
          onSearch={handleSearch}
          className="w-64"
        />
      </div>

      {/* V1: table + pagination share a single bordered container */}
      <div className="rounded-md border bg-white overflow-hidden">
        <ContactsDataTable
          columns={columns}
          data={trashed}
          isLoading={isLoading}
          rowSelection={rowSelection}
          onRowSelectionChange={setRowSelection}
          onRowClick={(row) => router.push(`/contacts/${row.id}`)}
          searchKey="displayName"
          borderless
        />
        <V1Pagination
          page={page}
          pageSize={pageSize}
          totalItems={totalItems}
          onPageChange={setPage}
          onPageSizeChange={(size) => {
            setPageSize(size)
            setPage(1)
          }}
        />
      </div>
    </div>
  )
}

/** V1-style pagination: page size dropdown left, numbered pages centered with first/prev/next/last arrows. */
function V1Pagination({
  page,
  pageSize,
  totalItems,
  onPageChange,
  onPageSizeChange,
}: {
  page: number
  pageSize: number
  totalItems: number
  onPageChange: (p: number) => void
  onPageSizeChange: (s: number) => void
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))
  const maxVisible = 9
  let startPage = Math.max(1, page - Math.floor(maxVisible / 2))
  const endPage = Math.min(totalPages, startPage + maxVisible - 1)
  startPage = Math.max(1, endPage - maxVisible + 1)
  const pages: number[] = []
  for (let p = startPage; p <= endPage; p++) pages.push(p)

  return (
    <div className="flex items-center justify-between px-2 py-2 border-t border-gray-100">
      <Select value={String(pageSize)} onValueChange={(v) => onPageSizeChange(Number(v))}>
        <SelectTrigger className="h-7 w-[60px] text-xs">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {[10, 15, 20, 50, 100].map((s) => (
            <SelectItem key={s} value={String(s)} className="text-xs">
              {s}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <div className="flex items-center gap-0.5">
        <button type="button" onClick={() => onPageChange(1)} disabled={page <= 1} className="h-[30px] w-7 inline-flex items-center justify-center rounded text-xs text-gray-500 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed">
          <ChevronsLeft className="h-3.5 w-3.5" />
        </button>
        <button type="button" onClick={() => onPageChange(page - 1)} disabled={page <= 1} className="h-[30px] w-7 inline-flex items-center justify-center rounded text-xs text-gray-500 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed">
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>
        {pages.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onPageChange(p)}
            className={cn(
              "h-[30px] min-w-[28px] px-2 inline-flex items-center justify-center rounded text-xs transition-colors",
              p === page
                ? "bg-[#0069B9] text-white font-bold"
                : "text-gray-700 hover:bg-gray-100"
            )}
          >
            {p}
          </button>
        ))}
        <button type="button" onClick={() => onPageChange(page + 1)} disabled={page >= totalPages} className="h-[30px] w-7 inline-flex items-center justify-center rounded text-xs text-gray-500 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed">
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
        <button type="button" onClick={() => onPageChange(totalPages)} disabled={page >= totalPages} className="h-[30px] w-7 inline-flex items-center justify-center rounded text-xs text-gray-500 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed">
          <ChevronsRight className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="w-[60px]" />
    </div>
  )
}
