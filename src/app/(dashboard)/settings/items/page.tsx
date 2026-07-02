"use client"

import { useState, useMemo, useCallback, useEffect } from "react"
import { ColumnDef, type SortingState } from "@tanstack/react-table"
import { PageHeader } from "@/components/layout/PageHeader"
import { usePersistedState } from "@/hooks/usePersistedState"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { SearchInput } from "@/components/shared/SearchInput"
import { ContactsDataTable } from "@/components/contacts/ContactsDataTable"
import { V1Pagination } from "@/components/shared/V1Pagination"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { useConfirmStore } from "@/stores/confirmStore"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Plus, Pencil, Trash2, ArrowUpDown } from "lucide-react"
import { mockItems, saveItems, type Item } from "@/lib/mockData/items.mock"
import { cn } from "@/lib/utils"
import { toast } from "@/lib/ui/app-toast"
import { useTranslation } from "@/hooks/useTranslation"

function FieldRow({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[140px_1fr] items-start gap-4">
      <div className="pt-2 text-sm font-medium text-gray-700">
        {label}{required && <span className="text-red-500 ml-1">•</span>}
      </div>
      <div>{children}</div>
    </div>
  )
}

export default function ItemsPage() {
  const { t } = useTranslation()
  const showConfirm = useConfirmStore((s) => s.show)
  const [items, setItemsRaw] = useState<Item[]>([])
  const [hydrated, setHydrated] = useState(false)
  useEffect(() => {
    setItemsRaw([...mockItems])
    setHydrated(true)
  }, [])
  const setItems = useCallback((updater: React.SetStateAction<Item[]>) => {
    setItemsRaw((prev) => {
      const next = typeof updater === "function" ? (updater as (p: Item[]) => Item[])(prev) : updater
      mockItems.length = 0
      mockItems.push(...next)
      saveItems()
      return next
    })
  }, [])
  const [search, setSearch] = usePersistedState<string>("wabooks_items_filter_search", "")
  const [sorting, setSorting] = usePersistedState<SortingState>("wabooks_items_sorting", [])
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(15)
  const [rowSelection, setRowSelection] = useState<Record<string, boolean>>({})
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<Item | null>(null)
  const [form, setForm] = useState({ code: "", name: "", specification: "", uom: "", unitPrice: 0, currency: "KHR" as "USD" | "KHR", type: "Service" as "Service" | "Product", description: "", autoCode: false, taxation: "", purchaseCost: 0, salesPrice: 0, properStock: 0 })

  const TAXATIONS = ["VAT 10%", "VAT 0%(VAT0)", "Exclusive of VAT", "VAT State Charge 10%", "VAT 15%", "VAT 25%", "VAT 6%"]

  const filtered = useMemo(() => {
    let result = [...items]
    if (search) { const q = search.toLowerCase(); result = result.filter(i => i.name.toLowerCase().includes(q) || i.code.toLowerCase().includes(q)) }
    return result
  }, [items, search])

  // Selection is index-based (matches ContactsDataTable's default row id); reset when the result set narrows.
  useEffect(() => {
    setPage(1)
    setRowSelection({})
  }, [search, pageSize])

  const selectedItems = useMemo(
    () => filtered.filter((_, idx) => rowSelection[String(idx)]),
    [filtered, rowSelection]
  )
  const selectedCount = selectedItems.length

  function openAdd() {
    setEditTarget(null)
    setForm({ code: "", name: "", specification: "", uom: "", unitPrice: 0, currency: "KHR", type: "Service", description: "", autoCode: false, taxation: "", purchaseCost: 0, salesPrice: 0, properStock: 0 })
    setIsModalOpen(true)
  }

  function openEdit(item: Item) {
    setEditTarget(item)
    setForm({
      code: item.code, name: item.name, specification: item.specification, uom: item.uom,
      unitPrice: item.unitPrice, currency: item.currency, type: item.type,
      description: item.description, autoCode: false,
      taxation: item.taxation ?? "",
      purchaseCost: item.purchaseCost ?? 0,
      salesPrice: item.salesPrice ?? item.unitPrice,
      properStock: item.properStock ?? 0,
    })
    setIsModalOpen(true)
  }

  function handleSave() {
    const codeFinal = form.autoCode && !form.code.trim() ? `AUTO-${Date.now()}` : form.code
    if (!codeFinal.trim()) { toast.error(t("settings.items.toasts.codeRequired")); return }
    if (!form.name.trim()) { toast.error(t("settings.items.toasts.nameRequired")); return }
    if (!form.taxation) { toast.error(t("settings.items.toasts.taxationRequired")); return }
    const payload = { ...form, code: codeFinal, unitPrice: form.salesPrice || form.unitPrice }
    if (editTarget) {
      setItems(prev => prev.map(i => i.id === editTarget.id ? { ...i, ...payload } : i))
      toast.success(t("settings.items.toasts.updated"))
    } else {
      setItems(prev => [...prev, { id: `i${Date.now()}`, ...payload }])
      toast.success(t("settings.items.toasts.created"))
    }
    setIsModalOpen(false)
  }

  const fmt = (currency: "USD" | "KHR", n?: number) => {
    if (n == null) return ""
    const prefix = currency === "USD" ? "$" : "R"
    return prefix + n.toLocaleString(undefined, {
      minimumFractionDigits: currency === "USD" ? 2 : 0,
      maximumFractionDigits: currency === "USD" ? 2 : 0,
    })
  }

  const columns: ColumnDef<Item>[] = useMemo(() => [
    {
      id: "select",
      header: ({ table }) => (
        <Checkbox
          checked={table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && "indeterminate")}
          onCheckedChange={(v) => table.toggleAllPageRowsSelected(!!v)}
          aria-label={t("settings.items.selectAll")}
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(v) => row.toggleSelected(!!v)}
          aria-label={t("settings.items.selectRow")}
          onClick={(e) => e.stopPropagation()}
        />
      ),
      enableSorting: false,
      enableHiding: false,
      size: 40,
      meta: { minWidth: "40px" },
    },
    {
      id: "code",
      accessorFn: (i) => i.code,
      header: ({ column }) => (
        <button onClick={() => column.toggleSorting(column.getIsSorted() === "asc")} className="inline-flex items-center text-xs font-semibold text-gray-700 hover:text-gray-900">
          {t("settings.items.colCode")} <ArrowUpDown className="ml-1 h-3 w-3" />
        </button>
      ),
      cell: ({ row }) => <span className="font-mono text-[#0069B9]">{row.original.code}</span>,
      meta: { minWidth: "120px" },
    },
    {
      id: "name",
      accessorFn: (i) => i.name,
      header: ({ column }) => (
        <button onClick={() => column.toggleSorting(column.getIsSorted() === "asc")} className="inline-flex items-center text-xs font-semibold text-gray-700 hover:text-gray-900">
          {t("settings.items.colName")} <ArrowUpDown className="ml-1 h-3 w-3" />
        </button>
      ),
      cell: ({ row }) => <span className="font-medium text-gray-800">{row.original.name}</span>,
      meta: { minWidth: "160px" },
    },
    { id: "specification", header: t("settings.items.colSpecifications"), enableSorting: false, cell: ({ row }) => <span className="text-gray-500">{row.original.specification}</span>, meta: { minWidth: "130px" } },
    { id: "uom", header: t("settings.items.colUnit"), enableSorting: false, cell: ({ row }) => <span className="text-gray-600">{row.original.uom}</span>, meta: { minWidth: "80px" } },
    { id: "taxation", header: t("settings.items.colTaxation"), enableSorting: false, cell: ({ row }) => <span className="text-gray-500">{row.original.taxation ?? ""}</span>, meta: { minWidth: "150px" } },
    { id: "currency", header: t("settings.items.colCurrency"), enableSorting: false, cell: ({ row }) => <span className="text-gray-600">{row.original.currency}</span>, meta: { minWidth: "90px" } },
    { id: "purchaseCost", header: () => <span className="block w-full text-right">{t("settings.items.colPurchaseCost")}</span>, enableSorting: false, cell: ({ row }) => <span className="block text-right tabular-nums text-gray-600">{fmt(row.original.currency, row.original.purchaseCost)}</span>, meta: { minWidth: "120px" } },
    { id: "salesPrice", header: () => <span className="block w-full text-right">{t("settings.items.colSalesPrice")}</span>, enableSorting: false, cell: ({ row }) => <span className="block text-right tabular-nums font-medium text-gray-800">{fmt(row.original.currency, row.original.salesPrice ?? row.original.unitPrice)}</span>, meta: { minWidth: "120px" } },
    { id: "properStock", header: () => <span className="block w-full text-right">{t("settings.items.colProperStock")}</span>, enableSorting: false, cell: ({ row }) => <span className="block text-right tabular-nums text-gray-600">{row.original.properStock ?? 0}</span>, meta: { minWidth: "110px" } },
  ], [t])

  return (
    <div className="flex flex-col h-full">
      <PageHeader
        title={t("settings.items.title")}
        className="border-b border-gray-200 pb-4 mb-4"
        action={
          <Button size="sm" className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white" onClick={openAdd}><Plus className="h-4 w-4 mr-1" /> {t("settings.actions.add")}</Button>
        }
      />

      <div className="flex items-center justify-between mb-4 shrink-0">
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={selectedCount !== 1}
            className={cn(
              selectedCount === 1
                ? "!text-[#0069B9] hover:!text-[#0069B9] border-blue-200 hover:bg-blue-50"
                : "!text-gray-400 hover:!text-gray-400 border-gray-200 hover:bg-transparent"
            )}
            onClick={() => openEdit(selectedItems[0])}
          >
            <Pencil className="h-4 w-4 mr-1" /> {t("settings.actions.edit")}
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={selectedCount === 0}
            className={cn(
              selectedCount > 0
                ? "!text-red-600 hover:!text-red-600 border-red-200 hover:bg-red-50"
                : "!text-gray-400 hover:!text-gray-400 border-gray-200 hover:bg-transparent"
            )}
            onClick={async () => {
              const confirmed = await showConfirm(t("settings.items.deleteConfirm"))
              if (!confirmed) return
              const ids = new Set(selectedItems.map(i => i.id))
              setItems(prev => prev.filter(x => !ids.has(x.id)))
              toast.success(t("settings.items.toasts.deletedCount", { count: selectedCount }))
              setRowSelection({})
            }}
          >
            <Trash2 className="h-4 w-4 mr-1" /> {t("settings.actions.delete")}{selectedCount > 0 ? ` (${selectedCount})` : ""}
          </Button>
        </div>
        <SearchInput placeholder={t("settings.items.search")} onSearch={setSearch} initialValue={search} className="w-56" />
      </div>

      {/* Table fills remaining height inside a single bordered container; total band + pagination sit below */}
      <div className="rounded-md border bg-white overflow-hidden flex-1 min-h-0 flex flex-col">
        <ContactsDataTable
          columns={columns}
          data={filtered}
          isLoading={!hydrated}
          rowSelection={rowSelection}
          onRowSelectionChange={setRowSelection}
          pageSize={pageSize}
          sorting={sorting}
          onSortingChange={setSorting}
          borderless
          emptyState={
            <div className="leading-relaxed">
              {t("settings.items.emptyTitle")}
              <br />
              {t("settings.items.emptyClick")} <span className="text-[#0069B9]">{t("settings.actions.add")}</span> {t("settings.items.emptyHint")}
            </div>
          }
          footerData={{
            firstAmountColId: "specification",
            labelColId: "code",
            countColId: "name",
            labelSticky: false,
            amountAlign: "right",
            stickyBottom: true,
            label: t("settings.items.totalLabel"),
            countUnit: t("settings.items.countUnit"),
            khr: { count: filtered.length, cells: [] },
          }}
        />
      </div>

      {hydrated && filtered.length > 0 && (
        <V1Pagination
          page={page}
          pageSize={pageSize}
          totalItems={filtered.length}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      )}

      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="w-[550px] max-w-[550px] max-h-[90vh] overflow-y-auto">
          <DialogHeader className="-mx-6 px-6 pb-4 border-b border-gray-200">
            <DialogTitle>{editTarget ? t("settings.items.dialog.editTitle") : t("settings.items.dialog.newTitle")}</DialogTitle>
          </DialogHeader>

          <div className="space-y-3">
            <FieldRow label={t("settings.items.dialog.code")} required>
              <div className="flex items-center gap-3">
                <Input
                  value={form.code}
                  onChange={e => setForm(f => ({ ...f, code: e.target.value }))}
                  disabled={form.autoCode}
                />
                <label className="flex items-center gap-2 text-sm whitespace-nowrap">
                  <Checkbox
                    checked={form.autoCode}
                    onCheckedChange={v => setForm(f => ({ ...f, autoCode: !!v, code: v ? "" : f.code }))}
                  />
                  {t("settings.items.dialog.auto")}
                </label>
              </div>
            </FieldRow>

            <FieldRow label={t("settings.items.dialog.name")} required>
              <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            </FieldRow>

            <FieldRow label={t("settings.items.dialog.specifications")}>
              <Input value={form.specification} onChange={e => setForm(f => ({ ...f, specification: e.target.value }))} />
            </FieldRow>

            <FieldRow label={t("settings.items.dialog.unit")}>
              <Input value={form.uom} onChange={e => setForm(f => ({ ...f, uom: e.target.value }))} />
            </FieldRow>

            <FieldRow label={t("settings.items.dialog.taxation")} required>
              <Select value={form.taxation} onValueChange={(v) => setForm(f => ({ ...f, taxation: v }))}>
                <SelectTrigger><SelectValue placeholder={t("settings.items.dialog.pleaseSelect")} /></SelectTrigger>
                <SelectContent>
                  {TAXATIONS.map(tx => <SelectItem key={tx} value={tx}>{tx}</SelectItem>)}
                </SelectContent>
              </Select>
            </FieldRow>

            <FieldRow label={t("settings.items.dialog.currency")} required>
              <RadioGroup value={form.currency} onValueChange={v => setForm(f => ({ ...f, currency: v as "USD" | "KHR" }))} className="flex gap-6">
                <div className="flex items-center gap-2"><RadioGroupItem value="USD" id="usd" /><Label htmlFor="usd">USD</Label></div>
                <div className="flex items-center gap-2"><RadioGroupItem value="KHR" id="khr" /><Label htmlFor="khr">KHR</Label></div>
              </RadioGroup>
            </FieldRow>

            <FieldRow label={t("settings.items.dialog.purchaseCost")}>
              <Input
                type="number"
                value={form.purchaseCost || ""}
                onChange={e => setForm(f => ({ ...f, purchaseCost: Number(e.target.value) }))}
              />
            </FieldRow>

            <FieldRow label={t("settings.items.dialog.salesPrice")}>
              <Input
                type="number"
                value={form.salesPrice || ""}
                onChange={e => setForm(f => ({ ...f, salesPrice: Number(e.target.value) }))}
              />
            </FieldRow>

            <FieldRow label={t("settings.items.dialog.properStock")}>
              <Input
                type="number"
                value={form.properStock || ""}
                onChange={e => setForm(f => ({ ...f, properStock: Number(e.target.value) }))}
              />
            </FieldRow>
          </div>

          <DialogFooter className="-mx-6 px-6 pt-4 border-t border-gray-200">
            <Button variant="outline" onClick={() => setIsModalOpen(false)}>{t("settings.actions.cancel")}</Button>
            <Button className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white" onClick={handleSave}>{t("settings.actions.save")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  )
}
