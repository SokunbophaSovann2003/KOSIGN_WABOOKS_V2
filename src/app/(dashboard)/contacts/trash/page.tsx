"use client"

import { useState, useCallback, useMemo } from "react"
import { useRouter } from "next/navigation"
import { ContactsDataTable } from "@/components/contacts/ContactsDataTable"
import { SearchInput } from "@/components/shared/SearchInput"
import { RotateCcw, FileSpreadsheet, Printer } from "lucide-react"
import { V1Pagination } from "@/components/shared/V1Pagination"
import { getContactColumns } from "@/components/contacts/ContactTable"
import { useConfirmStore } from "@/stores/confirmStore"
import { getContacts, restoreContact } from "@/lib/api/contacts"
import { format } from "date-fns"
import { exportContactsToExcel } from "@/lib/export-excel"
import { printContactsTable } from "@/lib/print-table"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useTranslation, type TranslationKey } from "@/hooks/useTranslation"
import { toast } from "@/lib/ui/app-toast"
import {
  ViewSettingPanel,
  loadViewSetting,
  type ViewSettingColumn,
} from "@/components/contacts/ViewSettingPanel"
import { PageHeader } from "@/components/layout/PageHeader"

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

  const columns = useMemo(
    () => getContactColumns({}, viewColumns, t, { hideNewActions: true }),
    [viewColumns, t]
  )

  const viewColumnLabelKey: Record<string, string> = {
    companyName: "contacts.columns.companyName",
    displayName: "contacts.columns.name",
    taxId: "contacts.columns.taxId",
    representative: "contacts.columns.representative",
    tel: "contacts.columns.tel",
    picInfo: "contacts.columns.picInfo",
    lastUpdate: "contacts.columns.lastUpdate",
    registerDate: "contacts.columns.registerDate",
    typeOfSupplier: "contacts.columns.typeOfSupplier",
    email: "contacts.columns.email",
  }

  const localizedViewColumns = useMemo(
    () =>
      viewColumns.map((col) => ({
        ...col,
        label: viewColumnLabelKey[col.id]
          ? t(viewColumnLabelKey[col.id] as TranslationKey)
          : col.label,
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [viewColumns, t]
  )

  return (
    <div className="h-full flex flex-col">
      <PageHeader
        title={t("common.trash")}
        className="border-b border-gray-200 pb-4 mb-4"
        action={
          <>
            <ViewSettingPanel columns={localizedViewColumns} onApply={setViewColumns} />
            <Button variant="ghost" size="icon" onClick={handleExport} title={t("contacts.export")} className="text-[#107C41] hover:text-[#107C41] hover:bg-[#107C41]/10">
              <FileSpreadsheet className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={handlePrint} title={t("contacts.print")} className="text-[#494949] hover:text-[#0069B9] hover:bg-transparent">
              <Printer className="h-4 w-4" />
            </Button>
          </>
        }
      />

      {/* Toolbar row: Restore (disabled until selection) + search */}
      <div className="flex items-center justify-between mb-3 gap-3 flex-wrap py-1.5 px-1">
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="sm"
            disabled={!hasSelection}
            onClick={handleBulkRestore}
            className="h-8 px-3 text-sm font-semibold border-gray-300 !text-gray-800 hover:bg-gray-50 hover:!text-gray-800 disabled:opacity-40"
          >
            <RotateCcw className="h-3.5 w-3.5 mr-1.5" /> {t("common.restore")}
          </Button>
          {hasSelection && (
            <span className="ml-2 text-[15px] font-bold text-gray-800">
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

      {/* Table */}
      <div className="rounded-md border bg-white flex-1 min-h-0 flex flex-col overflow-hidden">
        <ContactsDataTable
          columns={columns}
          data={trashed}
          isLoading={isLoading}
          rowSelection={rowSelection}
          onRowSelectionChange={setRowSelection}
          onRowClick={(row) => router.push(`/contacts/${row.id}`)}
          searchKey="displayName"
          borderless
          emptyState={
            <div className="leading-relaxed">
              Trash is empty.
              <br />
              Deleted contacts will appear here.
            </div>
          }
        />
      </div>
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
  )
}
