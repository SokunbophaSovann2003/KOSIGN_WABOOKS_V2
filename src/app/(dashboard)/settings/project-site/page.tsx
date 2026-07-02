"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { ColumnDef, type SortingState } from "@tanstack/react-table"
import { PageHeader } from "@/components/layout/PageHeader"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { DatePicker } from "@/components/shared/DatePicker"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ContactsDataTable } from "@/components/contacts/ContactsDataTable"
import { V1Pagination } from "@/components/shared/V1Pagination"
import { SearchInput } from "@/components/shared/SearchInput"
import { usePersistedState } from "@/hooks/usePersistedState"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { useConfirmStore } from "@/stores/confirmStore"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { useTranslation } from "@/hooks/useTranslation"
import { Trash2, FileText, MapPin, ArrowUpDown, MoreHorizontal, Eye, Pencil } from "lucide-react"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"
import { mockProjects, saveProjects, type Project } from "@/lib/mockData/projects.mock"
import { MemoPanel } from "@/components/contacts/MemoPanel"
import { cn } from "@/lib/utils"
import { toast } from "@/lib/ui/app-toast"

const DIAL_CODES = ["+855", "+1", "+44", "+81", "+82", "+86", "+66"]
const COUNTRIES = ["Cambodia", "Thailand", "Vietnam", "Laos", "Singapore", "Malaysia", "United States", "United Kingdom", "Japan", "Korea", "China"]

function formatPhone(p?: { code: string; number: string }) {
  if (!p || !p.number) return ""
  return `${p.code} ${p.number}`.trim()
}

function formatAddress(a?: { line1?: string; line2?: string; city?: string; country?: string }) {
  return [a?.line1, a?.line2, a?.city, a?.country].filter(Boolean).join(", ")
}

function LocationPopoverButton({ project }: { project: Project }) {
  const { t } = useTranslation()
  const fullAddress = formatAddress(project.address)
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          title={t("settings.project.location")}
          onClick={(e) => e.stopPropagation()}
          className="p-1 hover:text-gray-700"
        >
          <MapPin className="h-4 w-4" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        side="bottom"
        align="end"
        className="w-80 p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="text-sm text-gray-800 leading-relaxed">{fullAddress || t("settings.project.noAddress")}</p>
        {project.createdDate && (
          <div className="mt-3">
            <span className="text-xs text-gray-400">{t("settings.project.update")}: {project.createdDate}</span>
          </div>
        )}
      </PopoverContent>
    </Popover>
  )
}

function FieldRow({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[180px_1fr] items-start gap-4">
      <div className="flex items-center min-h-[30px] text-sm font-medium text-gray-700 whitespace-nowrap">
        {label}{required && <span className="text-red-500 ml-1">•</span>}
      </div>
      <div>{children}</div>
    </div>
  )
}

function PhoneInput({ value, onChange }: { value: { code: string; number: string }; onChange: (v: { code: string; number: string }) => void }) {
  return (
    <div className="flex gap-2">
      <Select value={value.code} onValueChange={(v) => onChange({ ...value, code: v })}>
        <SelectTrigger className="w-[80px] bg-white"><SelectValue /></SelectTrigger>
        <SelectContent>
          {DIAL_CODES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
        </SelectContent>
      </Select>
      <Input
        value={value.number}
        onChange={(e) => onChange({ ...value, number: e.target.value })}
        className="bg-white flex-1"
      />
    </div>
  )
}
type Tab = "all" | "active" | "inactive"

function formatAmount(currency: "USD" | "KHR", amount: number) {
  if (currency === "KHR") return "R" + amount.toLocaleString("en-US")
  return "$" + amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export default function ProjectSitePage() {
  const { t } = useTranslation()
  const router = useRouter()
  const showConfirm = useConfirmStore((s) => s.show)
  const [projects, setProjectsRaw] = useState<Project[]>([])
  useEffect(() => { setProjectsRaw([...mockProjects]) }, [])
  const setProjects = useCallback((updater: React.SetStateAction<Project[]>) => {
    setProjectsRaw((prev) => {
      const next = typeof updater === "function" ? (updater as (p: Project[]) => Project[])(prev) : updater
      mockProjects.length = 0
      mockProjects.push(...next)
      saveProjects()
      return next
    })
  }, [])
  const [tab, setTab] = useState<Tab>("all")
  const [search, setSearch] = usePersistedState<string>("wabooks_project_filter_search", "")
  const [sorting, setSorting] = usePersistedState<SortingState>("wabooks_project_sorting", [])
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(15)
  const [rowSelection, setRowSelection] = useState<Record<string, boolean>>({})

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<Project | null>(null)
  const emptyForm = (): Project => ({
    id: "", code: "", name: "", personInCharge: "", currency: "USD",
    contractAmount: 0, startDate: "", endDate: "",
    tel: { code: "+855", number: "" },
    fax: { code: "+855", number: "" },
    address: { line1: "", line2: "", city: "", country: "" },
    status: "Active", remarks: "",
  })
  const [form, setForm] = useState<Project>(emptyForm())
  const [autoCode, setAutoCode] = useState(false)

  const [memoTarget, setMemoTarget] = useState<Project | null>(null)
  const [viewTarget, setViewTarget] = useState<Project | null>(null)

  const activeCount = projects.filter(p => p.status === "Active").length
  const inactiveCount = projects.filter(p => p.status === "Inactive").length

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return projects
      .filter(p => tab === "all" || (tab === "active" ? p.status === "Active" : p.status === "Inactive"))
      .filter(p => !q || [p.code, p.name, p.personInCharge, p.tel?.number, p.tel?.code].some(v => v?.toLowerCase().includes(q)))
  }, [projects, tab, search])

  // Selection is index-based (matches ContactsDataTable's default row id); reset when the result set narrows.
  useEffect(() => {
    setPage(1)
    setRowSelection({})
  }, [search, tab, pageSize])

  const selectedProjects = useMemo(
    () => filtered.filter((_, idx) => rowSelection[String(idx)]),
    [filtered, rowSelection]
  )
  const selectedCount = selectedProjects.length

  const khrProjects = useMemo(() => filtered.filter(p => p.currency === "KHR"), [filtered])
  const usdProjects = useMemo(() => filtered.filter(p => p.currency === "USD"), [filtered])
  const totalKHR = useMemo(() => khrProjects.reduce((s, p) => s + p.contractAmount, 0), [khrProjects])
  const totalUSD = useMemo(() => usdProjects.reduce((s, p) => s + p.contractAmount, 0), [usdProjects])

  function openAdd() {
    setEditTarget(null)
    setForm(emptyForm())
    setAutoCode(false)
    setIsModalOpen(true)
  }
  function openEdit(p: Project) {
    setEditTarget(p)
    setForm({
      ...emptyForm(),
      ...p,
      tel: p.tel ?? { code: "+855", number: "" },
      fax: p.fax ?? { code: "+855", number: "" },
      address: p.address ?? { line1: "", line2: "", city: "", country: "" },
    })
    setAutoCode(false)
    setIsModalOpen(true)
  }

  function handleSave() {
    const codeFinal = autoCode && !form.code.trim() ? `AUTO-${Date.now()}` : form.code
    if (!codeFinal.trim() || !form.name.trim()) { toast.error(t("settings.project.codeNameRequired")); return }
    if (form.contractAmount == null || isNaN(form.contractAmount)) { toast.error(t("settings.project.contractAmountRequired")); return }
    if (!form.address?.line1?.trim()) { toast.error(t("settings.project.addressRequired")); return }
    form.code = codeFinal
    if (editTarget) {
      setProjects(prev => prev.map(p => p.id === editTarget.id ? { ...form, id: editTarget.id } : p))
      toast.success(t("settings.project.toasts.updated"))
    } else {
      setProjects(prev => [...prev, { ...form, id: `p${Date.now()}` }])
      toast.success(t("settings.project.toasts.added"))
    }
    setIsModalOpen(false)
  }

  async function handleBulkDelete() {
    const confirmed = await showConfirm(t("settings.project.deleteSelectedConfirm"))
    if (!confirmed) return
    const ids = new Set(selectedProjects.map(p => p.id))
    setProjects(prev => prev.filter(p => !ids.has(p.id)))
    toast.success(t("settings.project.projectsDeleted", { count: ids.size }))
    setRowSelection({})
  }

  async function handleDeleteOne(target: Project) {
    const confirmed = await showConfirm(t("settings.project.deleteOneConfirm"))
    if (!confirmed) return
    setProjects(prev => prev.filter(p => p.id !== target.id))
    toast.success(t("settings.project.toasts.deleted"))
  }

  const columns: ColumnDef<Project>[] = useMemo(() => [
    {
      id: "select",
      header: ({ table }) => (
        <Checkbox
          checked={table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && "indeterminate")}
          onCheckedChange={(v) => table.toggleAllPageRowsSelected(!!v)}
          aria-label={t("settings.project.selectAll")}
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(v) => row.toggleSelected(!!v)}
          aria-label={t("settings.project.selectRow")}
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
      accessorFn: (p) => p.code,
      header: ({ column }) => (
        <button onClick={() => column.toggleSorting(column.getIsSorted() === "asc")} className="inline-flex items-center text-xs font-semibold text-gray-700 hover:text-gray-900">
          {t("settings.project.columns.code")} <ArrowUpDown className="ml-1 h-3 w-3" />
        </button>
      ),
      cell: ({ row }) => <span className="font-mono text-[#0069B9]">{row.original.code}</span>,
      meta: { minWidth: "120px" },
    },
    {
      id: "name",
      accessorFn: (p) => p.name,
      header: ({ column }) => (
        <button onClick={() => column.toggleSorting(column.getIsSorted() === "asc")} className="inline-flex items-center text-xs font-semibold text-gray-700 hover:text-gray-900">
          {t("settings.project.columns.projectSite")} <ArrowUpDown className="ml-1 h-3 w-3" />
        </button>
      ),
      cell: ({ row }) => <span className="font-medium text-gray-800 block max-w-[240px] truncate" title={row.original.name}>{row.original.name}</span>,
      meta: { minWidth: "200px" },
    },
    {
      id: "personInCharge",
      accessorFn: (p) => p.personInCharge ?? "",
      header: ({ column }) => (
        <button onClick={() => column.toggleSorting(column.getIsSorted() === "asc")} className="inline-flex items-center text-xs font-semibold text-gray-700 hover:text-gray-900">
          {t("settings.project.columns.personInCharge")} <ArrowUpDown className="ml-1 h-3 w-3" />
        </button>
      ),
      cell: ({ row }) => <span className="text-gray-600">{row.original.personInCharge ?? ""}</span>,
      meta: { minWidth: "140px" },
    },
    {
      id: "currency",
      accessorFn: (p) => p.currency,
      header: ({ column }) => (
        <button onClick={() => column.toggleSorting(column.getIsSorted() === "asc")} className="inline-flex items-center text-xs font-semibold text-gray-700 hover:text-gray-900">
          {t("settings.project.columns.currency")} <ArrowUpDown className="ml-1 h-3 w-3" />
        </button>
      ),
      cell: ({ row }) => <span className="text-gray-600">{row.original.currency}</span>,
      meta: { minWidth: "90px" },
    },
    {
      id: "contractAmount",
      accessorFn: (p) => p.contractAmount,
      header: ({ column }) => (
        <button onClick={() => column.toggleSorting(column.getIsSorted() === "asc")} className="inline-flex items-center w-full justify-end text-xs font-semibold text-gray-700 hover:text-gray-900">
          {t("settings.project.columns.contractAmount")} <ArrowUpDown className="ml-1 h-3 w-3" />
        </button>
      ),
      cell: ({ row }) => <span className="block text-right tabular-nums text-gray-700">{formatAmount(row.original.currency, row.original.contractAmount)}</span>,
      meta: { minWidth: "150px" },
    },
    {
      id: "startDate",
      accessorFn: (p) => p.startDate ?? "",
      header: ({ column }) => (
        <button onClick={() => column.toggleSorting(column.getIsSorted() === "asc")} className="inline-flex items-center text-xs font-semibold text-gray-700 hover:text-gray-900">
          {t("settings.project.columns.startDate")} <ArrowUpDown className="ml-1 h-3 w-3" />
        </button>
      ),
      cell: ({ row }) => <span className="text-gray-600">{row.original.startDate ?? ""}</span>,
      meta: { minWidth: "110px" },
    },
    {
      id: "endDate",
      accessorFn: (p) => p.endDate ?? "",
      header: ({ column }) => (
        <button onClick={() => column.toggleSorting(column.getIsSorted() === "asc")} className="inline-flex items-center text-xs font-semibold text-gray-700 hover:text-gray-900">
          {t("settings.project.columns.endDate")} <ArrowUpDown className="ml-1 h-3 w-3" />
        </button>
      ),
      cell: ({ row }) => <span className="text-gray-600">{row.original.endDate ?? ""}</span>,
      meta: { minWidth: "110px" },
    },
    {
      id: "tel",
      header: t("settings.project.tel"),
      enableSorting: false,
      cell: ({ row }) => <span className="text-gray-600">{formatPhone(row.original.tel)}</span>,
      meta: { minWidth: "130px" },
    },
    {
      id: "status",
      accessorFn: (p) => p.status,
      header: ({ column }) => (
        <button onClick={() => column.toggleSorting(column.getIsSorted() === "asc")} className="inline-flex items-center text-xs font-semibold text-gray-700 hover:text-gray-900">
          {t("settings.project.columns.status")} <ArrowUpDown className="ml-1 h-3 w-3" />
        </button>
      ),
      cell: ({ row }) => <span className={row.original.status === "Active" ? "text-gray-700" : "text-gray-500"}>{row.original.status === "Active" ? t("settings.project.dialog.active") : t("settings.project.dialog.inactive")}</span>,
      meta: { minWidth: "100px" },
    },
    {
      id: "actions",
      header: "",
      enableSorting: false,
      enableHiding: false,
      cell: ({ row }) => {
        const p = row.original
        return (
          <div className="flex items-center gap-1 text-gray-400" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              title={t("settings.project.memo")}
              onClick={() => setMemoTarget(p)}
              className="p-1 hover:text-gray-700"
            >
              <FileText className="h-4 w-4" />
            </button>
            <LocationPopoverButton project={p} />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-[30px] w-7">
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-36">
                <DropdownMenuItem onClick={() => setViewTarget(p)}>
                  <Eye className="h-4 w-4 mr-2" /> {t("common.view")}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => openEdit(p)}>
                  <Pencil className="h-4 w-4 mr-2" /> {t("common.edit")}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => handleDeleteOne(p)}
                  className="text-red-600 focus:text-red-600"
                >
                  <Trash2 className="h-4 w-4 mr-2" /> {t("common.delete")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )
      },
      meta: { minWidth: "120px" },
    },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [t])

  return (
    <div className="flex flex-col h-full">
      <PageHeader
        title={t("settings.project.title")}
        className="border-b border-gray-200 pb-4 mb-4"
        action={
          <>
            <Button size="sm" variant="outline" className="w-24 border-[#0069B9] hover:bg-[#0069B9]/5" onClick={() => router.push("/settings/project-site/upload")}>
              {t("common.upload")}
            </Button>
            <Button size="sm" className="w-24 bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white" onClick={openAdd}>
              {t("settings.project.add")}
            </Button>
          </>
        }
      />

      <div className="flex items-center justify-between gap-3 mb-4 shrink-0 flex-wrap">
        <div className="flex items-center gap-6">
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
              onClick={() => openEdit(selectedProjects[0])}
            >
              <Pencil className="h-4 w-4 mr-1" /> {t("common.edit")}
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
              onClick={handleBulkDelete}
            >
              <Trash2 className="h-4 w-4 mr-1" /> {t("common.delete")}{selectedCount > 0 ? ` (${selectedCount})` : ""}
            </Button>
          </div>
          <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
            {([["all", t("settings.project.tabAll"), projects.length], ["active", t("settings.project.dialog.active"), activeCount], ["inactive", t("settings.project.dialog.inactive"), inactiveCount]] as const).map(([key, label, count]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key as Tab)}
                className={cn("px-3 py-1 text-sm rounded-md", tab === key ? "bg-white shadow-xs font-medium" : "text-gray-500")}
              >
                {label} [{count}]
              </button>
            ))}
          </div>
        </div>
        <SearchInput placeholder={t("settings.project.searchPlaceholder")} onSearch={setSearch} initialValue={search} className="w-64" />
      </div>

      {/* Table fills remaining height inside a single bordered container; total band + pagination sit below */}
      <div className="rounded-md border bg-white overflow-hidden flex-1 min-h-0 flex flex-col">
        <ContactsDataTable
          columns={columns}
          data={filtered}
          rowSelection={rowSelection}
          onRowSelectionChange={setRowSelection}
          onRowClick={(p) => setViewTarget(p)}
          pageSize={pageSize}
          sorting={sorting}
          onSortingChange={setSorting}
          borderless
          emptyState={
            <div className="leading-relaxed">
              {t("settings.project.emptyTitle")}
              <br />
              {t("settings.project.emptyHintBefore")} <span className="text-[#0069B9]">{t("settings.project.add")}</span> {t("settings.project.emptyHintAfter")}
            </div>
          }
          footerData={{
            firstAmountColId: "contractAmount",
            labelColId: "code",
            countColId: "name",
            labelSticky: false,
            amountAlign: "right",
            stickyBottom: true,
            countUnit: t("settings.project.countUnit"),
            khr: { count: khrProjects.length, cells: [{ colId: "contractAmount", value: formatAmount("KHR", totalKHR) }] },
            usd: { count: usdProjects.length, cells: [{ colId: "contractAmount", value: formatAmount("USD", totalUSD) }] },
          }}
        />
      </div>

      {filtered.length > 0 && (
        <V1Pagination
          page={page}
          pageSize={pageSize}
          totalItems={filtered.length}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      )}

      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" onOpenAutoFocus={(e) => e.preventDefault()}>
          <DialogHeader className="border-b border-gray-200 pb-4 -mx-6 px-6">
            <DialogTitle>{editTarget ? t("settings.project.dialog.editTitle") : t("settings.project.dialog.addTitle")}</DialogTitle>
          </DialogHeader>

          <div className="space-y-3">
            <FieldRow label={t("settings.project.columns.code")} required>
              <div className="flex items-center gap-3">
                <Input
                  value={form.code}
                  onChange={e => setForm(f => ({ ...f, code: e.target.value }))}
                  disabled={autoCode}
                  className="bg-white"
                />
                <label className="flex items-center gap-2 text-sm whitespace-nowrap">
                  <Checkbox checked={autoCode} onCheckedChange={(v) => { setAutoCode(!!v); if (v) setForm(f => ({ ...f, code: "" })) }} />
                  {t("settings.project.auto")}
                </label>
              </div>
            </FieldRow>

            <FieldRow label={t("settings.project.columns.projectSite")}>
              <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="bg-white" />
            </FieldRow>

            <FieldRow label={t("settings.project.columns.personInCharge")}>
              <Input
                value={form.personInCharge ?? ""}
                onChange={e => setForm(f => ({ ...f, personInCharge: e.target.value }))}
                className="bg-white"
              />
            </FieldRow>

            <FieldRow label={t("settings.project.columns.currency")} required>
              <RadioGroup value={form.currency} onValueChange={v => setForm(f => ({ ...f, currency: v as "USD" | "KHR" }))} className="flex gap-6 items-center min-h-[30px]">
                <div className="flex items-center gap-2"><RadioGroupItem value="KHR" id="cur-khr" /><Label htmlFor="cur-khr">KHR</Label></div>
                <div className="flex items-center gap-2"><RadioGroupItem value="USD" id="cur-usd" /><Label htmlFor="cur-usd">USD</Label></div>
              </RadioGroup>
            </FieldRow>

            <FieldRow label={t("settings.project.columns.contractAmount")} required>
              <Input
                type="number"
                value={form.contractAmount}
                onChange={e => setForm(f => ({ ...f, contractAmount: Number(e.target.value) }))}
                className="bg-white text-right"
              />
            </FieldRow>

            <FieldRow label={t("settings.project.columns.startDate")}>
              <DatePicker value={form.startDate ?? ""} onChange={(v) => setForm(f => ({ ...f, startDate: v }))} className="bg-white" />
            </FieldRow>

            <FieldRow label={t("settings.project.columns.endDate")}>
              <DatePicker value={form.endDate ?? ""} onChange={(v) => setForm(f => ({ ...f, endDate: v }))} className="bg-white" />
            </FieldRow>

            <FieldRow label={t("settings.project.tel")}>
              <PhoneInput
                value={form.tel ?? { code: "+855", number: "" }}
                onChange={(v) => setForm(f => ({ ...f, tel: v }))}
              />
            </FieldRow>

            <FieldRow label={t("settings.project.fax")}>
              <PhoneInput
                value={form.fax ?? { code: "+855", number: "" }}
                onChange={(v) => setForm(f => ({ ...f, fax: v }))}
              />
            </FieldRow>

            <FieldRow label={t("settings.project.address")} required>
              <div className="space-y-2">
                <Input
                  value={form.address?.line1 ?? ""}
                  onChange={e => setForm(f => ({ ...f, address: { ...f.address, line1: e.target.value } }))}
                  placeholder={t("settings.project.address1")}
                  className="bg-white"
                />
                <Input
                  value={form.address?.line2 ?? ""}
                  onChange={e => setForm(f => ({ ...f, address: { ...f.address, line2: e.target.value } }))}
                  placeholder={t("settings.project.address2")}
                  className="bg-white"
                />
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    value={form.address?.city ?? ""}
                    onChange={e => setForm(f => ({ ...f, address: { ...f.address, city: e.target.value } }))}
                    placeholder={t("settings.project.city")}
                    className="bg-white"
                  />
                  <Select
                    value={form.address?.country ?? ""}
                    onValueChange={(v) => setForm(f => ({ ...f, address: { ...f.address, country: v } }))}
                  >
                    <SelectTrigger className="bg-white"><SelectValue placeholder={t("settings.project.country")} /></SelectTrigger>
                    <SelectContent>
                      {COUNTRIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </FieldRow>

            <FieldRow label={t("settings.project.columns.status")}>
              <RadioGroup value={form.status} onValueChange={v => setForm(f => ({ ...f, status: v as "Active" | "Inactive" }))} className="flex gap-6 items-center min-h-[30px]">
                <div className="flex items-center gap-2"><RadioGroupItem value="Active" id="st-act" /><Label htmlFor="st-act">{t("settings.project.dialog.active")}</Label></div>
                <div className="flex items-center gap-2"><RadioGroupItem value="Inactive" id="st-inact" /><Label htmlFor="st-inact">{t("settings.project.dialog.inactive")}</Label></div>
              </RadioGroup>
            </FieldRow>

            <FieldRow label={t("settings.project.remarks")}>
              <Textarea
                value={form.remarks ?? ""}
                onChange={e => setForm(f => ({ ...f, remarks: e.target.value }))}
                placeholder={t("settings.project.remarks")}
                rows={4}
                className="bg-white"
              />
            </FieldRow>
          </div>

          <DialogFooter className="pt-4">
            <Button variant="outline" className="border-gray-300 !text-gray-700 hover:bg-gray-100 hover:!text-gray-700" onClick={() => setIsModalOpen(false)}>{t("common.cancel")}</Button>
            <Button className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white" onClick={handleSave}>{t("common.save")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!viewTarget} onOpenChange={(o) => !o && setViewTarget(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t("settings.project.detailTitle")}</DialogTitle>
          </DialogHeader>

          {viewTarget && (
            <div className="space-y-3">
              <FieldRow label={t("settings.project.columns.code")}>
                <Input value={viewTarget.code} disabled className="bg-gray-100 text-gray-600 disabled:opacity-100" />
              </FieldRow>

              <FieldRow label={t("settings.project.columns.projectSite")}>
                <Input value={viewTarget.name} disabled className="bg-gray-100 text-gray-600 disabled:opacity-100" />
              </FieldRow>

              <FieldRow label={t("settings.project.columns.personInCharge")}>
                <Input value={viewTarget.personInCharge ?? ""} disabled className="bg-gray-100 text-gray-600 disabled:opacity-100" />
              </FieldRow>

              <FieldRow label={t("settings.project.columns.currency")}>
                <RadioGroup value={viewTarget.currency} disabled className="flex gap-6">
                  <div className="flex items-center gap-2"><RadioGroupItem value="KHR" id="v-cur-khr" /><Label htmlFor="v-cur-khr">KHR</Label></div>
                  <div className="flex items-center gap-2"><RadioGroupItem value="USD" id="v-cur-usd" /><Label htmlFor="v-cur-usd">USD</Label></div>
                </RadioGroup>
              </FieldRow>

              <FieldRow label={t("settings.project.columns.contractAmount")}>
                <Input value={formatAmount(viewTarget.currency, viewTarget.contractAmount)} disabled className="bg-gray-100 text-gray-600 text-right disabled:opacity-100" />
              </FieldRow>

              <FieldRow label={t("settings.project.columns.startDate")}>
                <Input value={viewTarget.startDate ?? ""} disabled className="bg-gray-100 text-gray-600 disabled:opacity-100" />
              </FieldRow>

              <FieldRow label={t("settings.project.columns.endDate")}>
                <Input value={viewTarget.endDate ?? ""} disabled className="bg-gray-100 text-gray-600 disabled:opacity-100" />
              </FieldRow>

              <FieldRow label={t("settings.project.tel")}>
                <Input value={formatPhone(viewTarget.tel)} disabled className="bg-gray-100 text-gray-600 disabled:opacity-100" />
              </FieldRow>

              <FieldRow label={t("settings.project.fax")}>
                <Input value={formatPhone(viewTarget.fax)} disabled className="bg-gray-100 text-gray-600 disabled:opacity-100" />
              </FieldRow>

              <FieldRow label={t("settings.project.address")}>
                <div className="space-y-2">
                  <Input value={viewTarget.address?.line1 ?? ""} disabled placeholder={t("settings.project.address1")} className="bg-gray-100 text-gray-600 disabled:opacity-100" />
                  <Input value={viewTarget.address?.line2 ?? ""} disabled placeholder={t("settings.project.address2")} className="bg-gray-100 text-gray-600 disabled:opacity-100" />
                  <div className="grid grid-cols-2 gap-2">
                    <Input value={viewTarget.address?.city ?? ""} disabled placeholder={t("settings.project.city")} className="bg-gray-100 text-gray-600 disabled:opacity-100" />
                    <Input value={viewTarget.address?.country ?? ""} disabled placeholder={t("settings.project.country")} className="bg-gray-100 text-gray-600 disabled:opacity-100" />
                  </div>
                </div>
              </FieldRow>

              <FieldRow label={t("settings.project.columns.status")}>
                <RadioGroup value={viewTarget.status} disabled className="flex gap-6">
                  <div className="flex items-center gap-2"><RadioGroupItem value="Active" id="v-st-act" /><Label htmlFor="v-st-act">{t("settings.project.dialog.active")}</Label></div>
                  <div className="flex items-center gap-2"><RadioGroupItem value="Inactive" id="v-st-inact" /><Label htmlFor="v-st-inact">{t("settings.project.dialog.inactive")}</Label></div>
                </RadioGroup>
              </FieldRow>

              <FieldRow label={t("settings.project.remarks")}>
                <Textarea value={viewTarget.remarks ?? ""} disabled rows={4} className="bg-gray-100 text-gray-600 disabled:opacity-100" />
              </FieldRow>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setViewTarget(null)}>{t("common.close")}</Button>
            <Button
              className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white"
              onClick={() => {
                const target = viewTarget
                setViewTarget(null)
                if (target) openEdit(target)
              }}
            >
              <Pencil className="h-4 w-4 mr-1" /> {t("common.edit")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <MemoPanel
        open={!!memoTarget}
        onOpenChange={(open) => !open && setMemoTarget(null)}
        contactId={memoTarget ? `project:${memoTarget.id}` : ""}
        contactName={memoTarget?.name}
      />

    </div>
  )
}
