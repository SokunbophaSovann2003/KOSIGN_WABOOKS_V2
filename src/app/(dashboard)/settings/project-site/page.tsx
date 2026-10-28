"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { PageHeader } from "@/components/layout/PageHeader"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { useConfirmStore } from "@/stores/confirmStore"
import {
  Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList,
} from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { useTranslation } from "@/hooks/useTranslation"
import { Trash2, Search, FileText, MapPin, Upload, Plus, ArrowUpDown, MoreHorizontal, Eye, Pencil, ChevronDown } from "lucide-react"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"
import { mockProjects, saveProjects, type Project } from "@/lib/mockData/projects.mock"
import { MemoPanel } from "@/components/contacts/MemoPanel"
import { useUsersStore } from "@/stores/usersStore"
import { useEmployeesStore } from "@/stores/employeesStore"
import { cn } from "@/lib/utils"
import { toast } from "sonner"

type SortKey = "code" | "name" | "personInCharge" | "currency" | "contractAmount" | "startDate" | "endDate" | "status"
const DIAL_CODES = ["+855", "+1", "+44", "+81", "+82", "+86", "+66"]
const COUNTRIES = ["Cambodia", "Thailand", "Vietnam", "Laos", "Singapore", "Malaysia", "United States", "United Kingdom", "Japan", "Korea", "China"]

function formatPhone(p?: { code: string; number: string }) {
  if (!p || !p.number) return ""
  return `${p.code} ${p.number}`.trim()
}

function FieldRow({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[160px_1fr] items-start gap-4">
      <div className="pt-2 text-sm font-medium text-gray-700">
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
        <SelectTrigger className="w-28 bg-gray-50"><SelectValue /></SelectTrigger>
        <SelectContent>
          {DIAL_CODES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
        </SelectContent>
      </Select>
      <Input
        value={value.number}
        onChange={(e) => onChange({ ...value, number: e.target.value })}
        className="bg-gray-50 flex-1"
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
  const [search, setSearch] = useState("")
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [sortKey, setSortKey] = useState<SortKey>("name")
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc")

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
  const [personOpen, setPersonOpen] = useState(false)
  const users = useUsersStore((s) => s.users)
  const employees = useEmployeesStore((s) => s.employees)

  const personOptions = useMemo(() => {
    const opts: { name: string; subtitle: string }[] = []
    const seen = new Set<string>()
    for (const e of employees) {
      if (!e.subscribed) continue
      const name = `${e.nameEn.given} ${e.nameEn.family}`.trim()
      const key = name.toLowerCase()
      if (!name || seen.has(key)) continue
      seen.add(key)
      opts.push({ name, subtitle: e.email })
    }
    for (const u of users) {
      const key = u.name.toLowerCase()
      if (!u.name || seen.has(key)) continue
      seen.add(key)
      opts.push({ name: u.name, subtitle: u.idEmail })
    }
    return opts.sort((a, b) => a.name.localeCompare(b.name))
  }, [users, employees])

  const [uploadOpen, setUploadOpen] = useState(false)
  const [memoTarget, setMemoTarget] = useState<Project | null>(null)
  const [viewTarget, setViewTarget] = useState<Project | null>(null)

  const activeCount = projects.filter(p => p.status === "Active").length
  const inactiveCount = projects.filter(p => p.status === "Inactive").length

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return projects
      .filter(p => tab === "all" || (tab === "active" ? p.status === "Active" : p.status === "Inactive"))
      .filter(p => !q || [p.code, p.name, p.personInCharge, p.tel?.number, p.tel?.code].some(v => v?.toLowerCase().includes(q)))
      .sort((a, b) => {
        const av = a[sortKey] as string | number | undefined
        const bv = b[sortKey] as string | number | undefined
        if (av == null && bv == null) return 0
        if (av == null) return 1
        if (bv == null) return -1
        if (typeof av === "number" && typeof bv === "number") return sortDir === "asc" ? av - bv : bv - av
        return sortDir === "asc" ? String(av).localeCompare(String(bv)) : String(bv).localeCompare(String(av))
      })
  }, [projects, tab, search, sortKey, sortDir])

  const totalsByCurrency = useMemo(() => {
    const map = new Map<string, { count: number; sum: number }>()
    for (const p of filtered) {
      const prev = map.get(p.currency) ?? { count: 0, sum: 0 }
      map.set(p.currency, { count: prev.count + 1, sum: prev.sum + p.contractAmount })
    }
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b))
  }, [filtered])

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortDir(d => d === "asc" ? "desc" : "asc")
    else { setSortKey(key); setSortDir("asc") }
  }

  function toggleRow(id: string, checked: boolean) {
    setSelected(prev => {
      const next = new Set(prev)
      if (checked) next.add(id); else next.delete(id)
      return next
    })
  }
  function toggleAll(checked: boolean) {
    setSelected(checked ? new Set(filtered.map(p => p.id)) : new Set())
  }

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
    if (!codeFinal.trim() || !form.name.trim()) { toast.error("Code and Name are required."); return }
    if (form.contractAmount == null || isNaN(form.contractAmount)) { toast.error("Contract Amount is required."); return }
    if (!form.address?.line1?.trim()) { toast.error("Address is required."); return }
    form.code = codeFinal
    if (editTarget) {
      setProjects(prev => prev.map(p => p.id === editTarget.id ? { ...form, id: editTarget.id } : p))
      toast.success("Project updated")
    } else {
      setProjects(prev => [...prev, { ...form, id: `p${Date.now()}` }])
      toast.success("Project added")
    }
    setIsModalOpen(false)
  }

  async function handleBulkDelete() {
    const confirmed = await showConfirm("Would you like to delete the selected project/site(s)?")
    if (!confirmed) return
    setProjects(prev => prev.filter(p => !selected.has(p.id)))
    toast.success(`${selected.size} project(s) deleted`)
    setSelected(new Set())
  }

  async function handleDeleteOne(target: Project) {
    const confirmed = await showConfirm("Would you like to delete this project/site?")
    if (!confirmed) return
    setProjects(prev => prev.filter(p => p.id !== target.id))
    toast.success("Project deleted")
  }

  const allSelected = filtered.length > 0 && filtered.every(p => selected.has(p.id))

  function SortHeader({ label, k }: { label: string; k: SortKey }) {
    return (
      <button type="button" onClick={() => toggleSort(k)} className="flex items-center gap-1 font-bold">
        {label}
        <ArrowUpDown className={`h-3 w-3 ${sortKey === k ? "text-gray-700" : "text-gray-300"}`} />
      </button>
    )
  }

  return (
    <div>
      <PageHeader title={t("settings.project.title")} description={t("settings.project.subtitle")} />

      <div>
        <div className="flex items-center justify-between gap-3 py-3">
          <div className="flex items-center gap-6">
            {selected.size === 1 && (
              <Button
                variant="outline"
                size="sm"
                className="text-[#0069B9] border-blue-200 hover:bg-blue-50"
                onClick={() => {
                  const id = Array.from(selected)[0]
                  const p = projects.find(x => x.id === id)
                  if (p) openEdit(p)
                }}
              >
                <Pencil className="h-4 w-4 mr-1" /> Edit
              </Button>
            )}
            {selected.size > 0 && (
              <Button
                variant="outline"
                size="sm"
                className="text-red-600 border-red-200 hover:bg-red-50"
                onClick={handleBulkDelete}
              >
                <Trash2 className="h-4 w-4 mr-1" /> Delete ({selected.size})
              </Button>
            )}
            <div className="flex items-center gap-4 text-sm">
              <button type="button" onClick={() => setTab("all")} className={tab === "all" ? "font-semibold text-gray-900" : "text-gray-500 hover:text-gray-700"}>
                All <span className="text-[#0069B9]">({projects.length})</span>
              </button>
              <button type="button" onClick={() => setTab("active")} className={tab === "active" ? "font-semibold text-gray-900" : "text-gray-500 hover:text-gray-700"}>
                Active <span className="text-[#0069B9]">({activeCount})</span>
              </button>
              <button type="button" onClick={() => setTab("inactive")} className={tab === "inactive" ? "font-semibold text-gray-900" : "text-gray-500 hover:text-gray-700"}>
                Inactive <span className="text-red-500">({inactiveCount})</span>
              </button>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative max-w-xs w-full">
              <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Code/Name/Nickname/PIC"
                className="pl-8"
              />
            </div>
            <Button size="sm" className="bg-[#0069B9] hover:bg-[#0057A0]" onClick={openAdd}>Add</Button>
            <Button size="sm" className="bg-[#0069B9] hover:bg-[#0057A0]" onClick={() => setUploadOpen(true)}>Upload</Button>
          </div>
        </div>

        <div className="bg-white rounded-lg border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-gray-50 hover:bg-gray-50">
              <TableHead className="w-10">
                <Checkbox checked={allSelected} onCheckedChange={(v) => toggleAll(!!v)} />
              </TableHead>
              <TableHead><SortHeader label="Code" k="code" /></TableHead>
              <TableHead><SortHeader label="Project/Site" k="name" /></TableHead>
              <TableHead><SortHeader label="Person in Charge" k="personInCharge" /></TableHead>
              <TableHead><SortHeader label="Currency" k="currency" /></TableHead>
              <TableHead className="text-right"><div className="flex justify-end"><SortHeader label="Contract(Order) Amount" k="contractAmount" /></div></TableHead>
              <TableHead><SortHeader label="Start Date" k="startDate" /></TableHead>
              <TableHead><SortHeader label="End Date" k="endDate" /></TableHead>
              <TableHead>TEL</TableHead>
              <TableHead><SortHeader label="Status" k="status" /></TableHead>
              <TableHead className="w-28"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((p) => (
              <TableRow key={p.id} className="hover:bg-gray-50 cursor-pointer" onClick={() => openEdit(p)}>
                <TableCell onClick={(e) => e.stopPropagation()}>
                  <Checkbox checked={selected.has(p.id)} onCheckedChange={(v) => toggleRow(p.id, !!v)} />
                </TableCell>
                <TableCell className="text-sm">{p.code}</TableCell>
                <TableCell className="text-sm max-w-[240px] truncate" title={p.name}>{p.name}</TableCell>
                <TableCell className="text-sm">{p.personInCharge ?? ""}</TableCell>
                <TableCell className="text-sm">{p.currency}</TableCell>
                <TableCell className="text-sm text-right tabular-nums">{formatAmount(p.currency, p.contractAmount)}</TableCell>
                <TableCell className="text-sm">{p.startDate ?? ""}</TableCell>
                <TableCell className="text-sm">{p.endDate ?? ""}</TableCell>
                <TableCell className="text-sm">{formatPhone(p.tel)}</TableCell>
                <TableCell className={`text-sm ${p.status === "Active" ? "text-gray-700" : "text-gray-500"}`}>{p.status}</TableCell>
                <TableCell onClick={(e) => e.stopPropagation()}>
                  <div className="flex items-center gap-1 text-gray-400">
                    <button
                      type="button"
                      title="Memo"
                      onClick={() => setMemoTarget(p)}
                      className="p-1 hover:text-gray-700"
                    >
                      <FileText className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      title={p.location || "Location"}
                      onClick={() => toast.info(p.location || "No location set")}
                      className="p-1 hover:text-gray-700"
                    >
                      <MapPin className="h-4 w-4" />
                    </button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-[30px] w-7">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-36">
                        <DropdownMenuItem onClick={() => setViewTarget(p)}>
                          <Eye className="h-4 w-4 mr-2" /> View
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => openEdit(p)}>
                          <Pencil className="h-4 w-4 mr-2" /> Edit
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => handleDeleteOne(p)}
                          className="text-red-600 focus:text-red-600"
                        >
                          <Trash2 className="h-4 w-4 mr-2" /> Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={11} className="text-center text-gray-400 py-10">No projects found.</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>

        {totalsByCurrency.length > 0 && (
          <div className="border-t">
            <Table>
              <TableBody>
                {totalsByCurrency.map(([ccy, { count, sum }]) => (
                  <TableRow key={ccy} className="bg-gray-50 hover:bg-gray-50">
                    <TableCell className="w-10"></TableCell>
                    <TableCell className="text-sm font-semibold">Total ({ccy})</TableCell>
                    <TableCell className="text-sm">{count} project/site(s)</TableCell>
                    <TableCell colSpan={2}></TableCell>
                    <TableCell className="text-sm font-semibold text-right tabular-nums">{formatAmount(ccy as "USD" | "KHR", sum)}</TableCell>
                    <TableCell colSpan={5}></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
        </div>
      </div>

      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editTarget ? "Edit Project/Site" : "Add Project/Site"}</DialogTitle>
          </DialogHeader>

          <div className="space-y-3">
            <FieldRow label="Code" required>
              <div className="flex items-center gap-3">
                <Input
                  value={form.code}
                  onChange={e => setForm(f => ({ ...f, code: e.target.value }))}
                  disabled={autoCode}
                  className="bg-gray-50"
                />
                <label className="flex items-center gap-2 text-sm whitespace-nowrap">
                  <Checkbox checked={autoCode} onCheckedChange={(v) => { setAutoCode(!!v); if (v) setForm(f => ({ ...f, code: "" })) }} />
                  Auto
                </label>
              </div>
            </FieldRow>

            <FieldRow label="Project/Site">
              <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="bg-gray-50" />
            </FieldRow>

            <FieldRow label="Person in Charge">
              <Popover open={personOpen} onOpenChange={setPersonOpen}>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    role="combobox"
                    aria-expanded={personOpen}
                    className={cn(
                      "h-[30px] w-full justify-between font-normal bg-gray-50",
                      !form.personInCharge && "text-muted-foreground"
                    )}
                  >
                    <span className="truncate">
                      {form.personInCharge || "Search and select a user..."}
                    </span>
                    <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
                  <Command>
                    <CommandInput placeholder="Search users..."  />
                    <CommandList>
                      <CommandEmpty>No users found.</CommandEmpty>
                      <CommandGroup>
                        {personOptions.map((p) => (
                          <CommandItem
                            key={p.name}
                            value={`${p.name} ${p.subtitle}`}
                            onSelect={() => {
                              setForm(f => ({ ...f, personInCharge: p.name }))
                              setPersonOpen(false)
                            }}
                            className="cursor-pointer"
                          >
                            <div className="flex-1 min-w-0">
                              <div className="text-sm font-medium truncate">{p.name}</div>
                              <div className="text-[11px] text-gray-500 truncate">{p.subtitle}</div>
                            </div>
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </FieldRow>

            <FieldRow label="Currency" required>
              <RadioGroup value={form.currency} onValueChange={v => setForm(f => ({ ...f, currency: v as "USD" | "KHR" }))} className="flex gap-6">
                <div className="flex items-center gap-2"><RadioGroupItem value="KHR" id="cur-khr" /><Label htmlFor="cur-khr">KHR</Label></div>
                <div className="flex items-center gap-2"><RadioGroupItem value="USD" id="cur-usd" /><Label htmlFor="cur-usd">USD</Label></div>
              </RadioGroup>
            </FieldRow>

            <FieldRow label="Contract(Order) Amount" required>
              <Input
                type="number"
                value={form.contractAmount}
                onChange={e => setForm(f => ({ ...f, contractAmount: Number(e.target.value) }))}
                className="bg-gray-50 text-right"
              />
            </FieldRow>

            <FieldRow label="Start Date">
              <Input type="date" value={form.startDate ?? ""} onChange={e => setForm(f => ({ ...f, startDate: e.target.value }))} className="bg-gray-50" />
            </FieldRow>

            <FieldRow label="End Date">
              <Input type="date" value={form.endDate ?? ""} onChange={e => setForm(f => ({ ...f, endDate: e.target.value }))} className="bg-gray-50" />
            </FieldRow>

            <FieldRow label="TEL">
              <PhoneInput
                value={form.tel ?? { code: "+855", number: "" }}
                onChange={(v) => setForm(f => ({ ...f, tel: v }))}
              />
            </FieldRow>

            <FieldRow label="FAX">
              <PhoneInput
                value={form.fax ?? { code: "+855", number: "" }}
                onChange={(v) => setForm(f => ({ ...f, fax: v }))}
              />
            </FieldRow>

            <FieldRow label="Address" required>
              <div className="space-y-2">
                <Input
                  value={form.address?.line1 ?? ""}
                  onChange={e => setForm(f => ({ ...f, address: { ...f.address, line1: e.target.value } }))}
                  placeholder="address1"
                  className="bg-gray-50"
                />
                <Input
                  value={form.address?.line2 ?? ""}
                  onChange={e => setForm(f => ({ ...f, address: { ...f.address, line2: e.target.value } }))}
                  placeholder="address2"
                  className="bg-gray-50"
                />
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    value={form.address?.city ?? ""}
                    onChange={e => setForm(f => ({ ...f, address: { ...f.address, city: e.target.value } }))}
                    placeholder="City"
                    className="bg-gray-50"
                  />
                  <Select
                    value={form.address?.country ?? ""}
                    onValueChange={(v) => setForm(f => ({ ...f, address: { ...f.address, country: v } }))}
                  >
                    <SelectTrigger className="bg-gray-50"><SelectValue placeholder="Country" /></SelectTrigger>
                    <SelectContent>
                      {COUNTRIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </FieldRow>

            <FieldRow label="Status">
              <RadioGroup value={form.status} onValueChange={v => setForm(f => ({ ...f, status: v as "Active" | "Inactive" }))} className="flex gap-6">
                <div className="flex items-center gap-2"><RadioGroupItem value="Active" id="st-act" /><Label htmlFor="st-act">Active</Label></div>
                <div className="flex items-center gap-2"><RadioGroupItem value="Inactive" id="st-inact" /><Label htmlFor="st-inact">Inactive</Label></div>
              </RadioGroup>
            </FieldRow>

            <FieldRow label="Remarks">
              <Textarea
                value={form.remarks ?? ""}
                onChange={e => setForm(f => ({ ...f, remarks: e.target.value }))}
                placeholder="Remarks"
                rows={4}
                className="bg-gray-50"
              />
            </FieldRow>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button className="bg-[#0069B9] hover:bg-[#0057A0]" onClick={handleSave}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Upload Projects</DialogTitle></DialogHeader>
          <div className="py-4 text-sm text-gray-600 space-y-3">
            <p>Upload a CSV or Excel file containing your projects.</p>
            <div className="border-2 border-dashed rounded-lg p-6 text-center">
              <Upload className="h-8 w-8 mx-auto text-gray-400 mb-2" />
              <p className="text-xs text-gray-500">Drag &amp; drop or click to select a file</p>
              <input type="file" className="mt-3 text-xs" accept=".csv,.xlsx,.xls" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setUploadOpen(false)}>Cancel</Button>
            <Button className="bg-[#0069B9] hover:bg-[#0057A0]" onClick={() => { toast.success("Upload started"); setUploadOpen(false) }}>
              <Plus className="h-4 w-4 mr-1" /> Upload
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!viewTarget} onOpenChange={(o) => !o && setViewTarget(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{viewTarget?.name}</DialogTitle></DialogHeader>
          {viewTarget && (
            <dl className="grid grid-cols-[140px_1fr] gap-y-2 text-sm">
              <dt className="text-gray-500">Code</dt><dd>{viewTarget.code}</dd>
              <dt className="text-gray-500">Person in Charge</dt><dd>{viewTarget.personInCharge || "-"}</dd>
              <dt className="text-gray-500">Currency</dt><dd>{viewTarget.currency}</dd>
              <dt className="text-gray-500">Contract Amount</dt><dd>{formatAmount(viewTarget.currency, viewTarget.contractAmount)}</dd>
              <dt className="text-gray-500">Start Date</dt><dd>{viewTarget.startDate || "-"}</dd>
              <dt className="text-gray-500">End Date</dt><dd>{viewTarget.endDate || "-"}</dd>
              <dt className="text-gray-500">TEL</dt><dd>{formatPhone(viewTarget.tel) || "-"}</dd>
              <dt className="text-gray-500">FAX</dt><dd>{formatPhone(viewTarget.fax) || "-"}</dd>
              <dt className="text-gray-500">Address</dt>
              <dd>
                {[viewTarget.address?.line1, viewTarget.address?.line2, viewTarget.address?.city, viewTarget.address?.country]
                  .filter(Boolean).join(", ") || "-"}
              </dd>
              <dt className="text-gray-500">Status</dt><dd>{viewTarget.status}</dd>
              <dt className="text-gray-500">Remarks</dt><dd className="whitespace-pre-wrap">{viewTarget.remarks || "-"}</dd>
            </dl>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setViewTarget(null)}>Close</Button>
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
