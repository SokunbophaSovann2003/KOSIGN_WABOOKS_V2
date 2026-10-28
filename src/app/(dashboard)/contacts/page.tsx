"use client"

import { Suspense, useState, useCallback, useMemo } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { ContactsDataTable } from "@/components/contacts/ContactsDataTable"
import { SearchInput } from "@/components/shared/SearchInput"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react"
import { getContactColumns } from "@/components/contacts/ContactTable"
import { SetCategoryModal } from "@/components/contacts/SetCategoryModal"
import { useConfirmStore } from "@/stores/confirmStore"
import { getContacts, softDeleteContact, setContactCategories } from "@/lib/api/contacts"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { useCategoryStore } from "@/stores/categoryStore"
import { Button } from "@/components/ui/button"
import { FileSpreadsheet, Printer, Tag, Copy, Trash2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { useTranslation } from "@/hooks/useTranslation"
import { toast } from "sonner"
import { format } from "date-fns"
import { exportContactsToExcel } from "@/lib/export-excel"
import { printContactsTable } from "@/lib/print-table"
import {
  ViewSettingPanel,
  loadViewSetting,
  type ViewSettingColumn,
} from "@/components/contacts/ViewSettingPanel"
import type { Contact } from "@/types/contact.types"
import { InvoiceForm } from "@/components/sales/InvoiceForm"
import { NewBillModal } from "@/components/purchases/NewBillModal"
import { NewQuotationModal } from "@/components/sales/NewQuotationModal"
import { NewPurchaseOrderModal } from "@/components/purchases/NewPurchaseOrderModal"
import { MemoPanel } from "@/components/contacts/MemoPanel"

export default function ContactsPageWrapper() {
  return <Suspense><ContactsPageInner /></Suspense>
}

function ContactsPageInner() {
  const { t } = useTranslation()
  const router = useRouter()
  const queryClient = useQueryClient()
  const searchParams = useSearchParams()
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(15)
  const [rowSelection, setRowSelection] = useState<Record<string, boolean>>({})
  const [showSetCategory, setShowSetCategory] = useState(false)
  const showConfirm = useConfirmStore((s) => s.show)
  const [viewColumns, setViewColumns] = useState<ViewSettingColumn[]>(() => loadViewSetting())
  const [docModal, setDocModal] = useState<
    | { type: "commercialInvoice" | "taxInvoice" | "bill" | "quotation" | "purchaseOrder"; contactId: string }
    | null
  >(null)
  const [memoContact, setMemoContact] = useState<Contact | null>(null)

  const activeCategoryId = searchParams.get("category")
  const { getCategoryById } = useCategoryStore()
  const activeCategory = activeCategoryId ? getCategoryById(activeCategoryId) : null

  const { data, isLoading } = useQuery({
    queryKey: ["contacts", { page, pageSize, search, categoryId: activeCategoryId }],
    queryFn: () =>
      getContacts({
        page,
        pageSize,
        search,
        categoryId: activeCategoryId || undefined,
      }),
  })

  const contacts = useMemo(() => data?.data || [], [data?.data])
  const totalItems = data?.total || 0
  const selectedCount = Object.keys(rowSelection).filter((k) => rowSelection[k]).length

  const selectedContacts = useMemo(() => {
    return contacts.filter((_, idx) => rowSelection[String(idx)])
  }, [contacts, rowSelection])

  const handleSearch = useCallback((value: string) => {
    setSearch(value)
    setPage(1)
  }, [])

  const handleSetCategoryApply = useCallback(
    async (contactIds: string[], categoryIds: string[]) => {
      await setContactCategories(contactIds, categoryIds)
      await queryClient.invalidateQueries({ queryKey: ["contacts"] })
      setRowSelection({})
    },
    [queryClient]
  )


  const handleBulkDelete = useCallback(async () => {
    if (selectedContacts.length === 0) return
    const confirmed = await showConfirm(`Do you want to move the ${selectedContacts.length} selected contact(s) to Trash?`)
    if (!confirmed) return
    await Promise.all(selectedContacts.map((c) => softDeleteContact(c.id)))
    await queryClient.invalidateQueries({ queryKey: ["contacts"] })
    setRowSelection({})
    toast.success(`${selectedContacts.length} contact(s) moved to Trash`)
  }, [showConfirm, selectedContacts, queryClient])

  const columns = useMemo(
    () =>
      getContactColumns(
        {
          onCommercialInvoice: (c) => setDocModal({ type: "commercialInvoice", contactId: c.id }),
          onTaxInvoice: (c) => setDocModal({ type: "taxInvoice", contactId: c.id }),
          onNewBill: (c) => setDocModal({ type: "bill", contactId: c.id }),
          onNewQuotation: (c) => setDocModal({ type: "quotation", contactId: c.id }),
          onNewPurchaseOrder: (c) => setDocModal({ type: "purchaseOrder", contactId: c.id }),
          onMemo: (c) => setMemoContact(c),
        },
        viewColumns,
        t
      ),
    [viewColumns, t]
  )

  const handleExport = useCallback(async () => {
    const all = await getContacts({
      page: 1,
      pageSize: 100000,
      search,
      categoryId: activeCategoryId || undefined,
    })
    if (all.data.length === 0) {
      toast.error("No contacts to export")
      return
    }
    const fileName = `Contacts Inquiry_${format(new Date(), "ddMMyyyy")}.xlsx`
    exportContactsToExcel(all.data, fileName)
  }, [search, activeCategoryId])

  const handleDownloadSelected = useCallback(() => {
    if (selectedContacts.length === 0) return
    const fileName = `Contacts Inquiry_${format(new Date(), "ddMMyyyy")}.xlsx`
    exportContactsToExcel(selectedContacts, fileName)
  }, [selectedContacts])

  const handlePrint = useCallback(async () => {
    const all = await getContacts({
      page: 1,
      pageSize: 100000,
      search,
      categoryId: activeCategoryId || undefined,
    })
    if (all.data.length === 0) {
      toast.error("No contacts to print")
      return
    }
    const filterLabel = activeCategory ? `Category: ${activeCategory.name}` : undefined
    const visibleColumnIds = viewColumns.filter((c) => c.visible).map((c) => c.id) as Parameters<typeof printContactsTable>[3]
    printContactsTable(all.data, "Contacts Inquiry", filterLabel, visibleColumnIds)
  }, [search, activeCategoryId, activeCategory, viewColumns])

  const description = activeCategory
    ? `Filtered by: ${activeCategory.name}`
    : t("contacts.subtitle")

  const hasSelection = selectedCount > 0
  const handleCopy = () => {
    const [only] = selectedContacts
    if (!only) return
    router.push(`/contacts/add?copyFrom=${only.id}`)
  }

  return (
    <div>
      {/* Title row: page title (left) + view/export/print + Add + Upload (right) — matches V1 */}
      <div className="flex items-start justify-between gap-3 flex-wrap pb-3 mb-3 border-b border-gray-200">
        <div>
          <h1 className="text-[20px] font-bold text-gray-800 leading-tight">
            {t("contacts.title")}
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
          <Button
            size="sm"
            className="bg-[#0069B9] hover:bg-[#0057A0] h-[30px] px-6 text-sm font-bold"
            onClick={() => router.push("/contacts/add")}
          >
            Add
          </Button>
          <Button
            size="sm"
            className="bg-[#0069B9] hover:bg-[#0057A0] h-[30px] px-6 text-sm font-bold"
            onClick={() => router.push("/contacts/upload")}
          >
            Upload
          </Button>
        </div>
      </div>

      {/* Toolbar row: bulk actions (left) + search (right) — always visible, V1-style */}
      <div className="flex items-center justify-between mb-3 gap-3 flex-wrap py-1.5 px-1">
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            disabled={!hasSelection || selectedCount !== 1}
            onClick={handleCopy}
            className="h-[30px] px-2 text-xs text-gray-700 hover:text-gray-900 disabled:text-gray-400"
          >
            <Copy className="h-3.5 w-3.5 mr-1" /> {t("invoice.copy")}
          </Button>
          <SetCategoryModal
            open={showSetCategory}
            onOpenChange={setShowSetCategory}
            selectedContacts={selectedContacts}
            onApply={handleSetCategoryApply}
            trigger={
              <Button
                variant="ghost"
                size="sm"
                disabled={!hasSelection}
                className="h-[30px] px-2 text-xs text-gray-700 hover:text-gray-900 disabled:text-gray-400"
              >
                <Tag className="h-3.5 w-3.5 mr-1" /> Set Category
              </Button>
            }
          />
          <Button
            variant="ghost"
            size="sm"
            disabled={!hasSelection}
            onClick={handleBulkDelete}
            className="h-[30px] px-2 text-xs text-[#CB0D0D] hover:text-[#CB0D0D] hover:bg-red-50 disabled:text-gray-400"
          >
            <Trash2 className="h-3.5 w-3.5 mr-1" /> {t("common.delete")}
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
          data={contacts}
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


      <InvoiceForm
        type={docModal?.type === "commercialInvoice" ? "commercial" : "tax"}
        open={docModal?.type === "taxInvoice" || docModal?.type === "commercialInvoice"}
        onOpenChange={(open) => !open && setDocModal(null)}
        onSave={() => setDocModal(null)}
        initialContactId={
          docModal?.type === "taxInvoice" || docModal?.type === "commercialInvoice"
            ? docModal.contactId
            : undefined
        }
      />
      <NewBillModal
        open={docModal?.type === "bill"}
        onOpenChange={(open) => !open && setDocModal(null)}
        onSave={() => setDocModal(null)}
        initialContactId={docModal?.type === "bill" ? docModal.contactId : undefined}
      />
      <NewQuotationModal
        open={docModal?.type === "quotation"}
        onOpenChange={(open) => !open && setDocModal(null)}
        onSave={() => setDocModal(null)}
        initialContactId={docModal?.type === "quotation" ? docModal.contactId : undefined}
      />
      <NewPurchaseOrderModal
        open={docModal?.type === "purchaseOrder"}
        onOpenChange={(open) => !open && setDocModal(null)}
        onSave={() => setDocModal(null)}
        initialContactId={docModal?.type === "purchaseOrder" ? docModal.contactId : undefined}
      />

      <MemoPanel
        open={!!memoContact}
        onOpenChange={(open) => !open && setMemoContact(null)}
        contactId={memoContact?.id ?? ""}
        contactName={memoContact?.displayName}
      />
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
  // Build the visible page range: show up to 9 numbered links around current page.
  const maxVisible = 9
  let startPage = Math.max(1, page - Math.floor(maxVisible / 2))
  const endPage = Math.min(totalPages, startPage + maxVisible - 1)
  startPage = Math.max(1, endPage - maxVisible + 1)
  const pages: number[] = []
  for (let p = startPage; p <= endPage; p++) pages.push(p)

  return (
    <div className="flex items-center justify-between px-2 py-2 border-t border-gray-100">
      {/* Left — page size selector */}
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

      {/* Center — first / prev / numbered / next / last */}
      <div className="flex items-center gap-0.5">
        <button
          type="button"
          onClick={() => onPageChange(1)}
          disabled={page <= 1}
          className="h-[30px] w-7 inline-flex items-center justify-center rounded text-xs text-gray-500 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <ChevronsLeft className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="h-[30px] w-7 inline-flex items-center justify-center rounded text-xs text-gray-500 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed"
        >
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
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          className="h-7 w-7 inline-flex items-center justify-center rounded text-xs text-gray-500 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onPageChange(totalPages)}
          disabled={page >= totalPages}
          className="h-7 w-7 inline-flex items-center justify-center rounded text-xs text-gray-500 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <ChevronsRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Right — spacer to balance the layout (V1 has this) */}
      <div className="w-[60px]" />
    </div>
  )
}
