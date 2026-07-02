"use client"

import { useState, useMemo } from "react"
import { PageHeader } from "@/components/layout/PageHeader"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { V1Pagination } from "@/components/shared/V1Pagination"
import { cn } from "@/lib/utils"
import { useConfirmStore } from "@/stores/confirmStore"
import { useTranslation } from "@/hooks/useTranslation"
import { ArrowUpDown, HelpCircle, Pencil, Search, Trash2, UserIcon } from "lucide-react"
import { type SystemUser, type UserRole } from "@/lib/mockData/users.mock"
import { useUsersStore } from "@/stores/usersStore"
import { useEmployeesStore } from "@/stores/employeesStore"
import { toast } from "@/lib/ui/app-toast"

type SortKey = "name" | "idEmail" | "mobileNo" | "email" | "role"

type UserSource = "user" | "employee"
type Row = SystemUser & { source: UserSource; empId?: string }

export default function UserManagementPage() {
  const { t } = useTranslation()
  const showConfirm = useConfirmStore((s) => s.show)
  const users = useUsersStore((s) => s.users)
  const addUserToStore = useUsersStore((s) => s.addUser)
  const updateUserInStore = useUsersStore((s) => s.updateUser)
  const removeUserFromStore = useUsersStore((s) => s.removeUser)
  const employees = useEmployeesStore((s) => s.employees)
  const updateEmployee = useEmployeesStore((s) => s.updateEmployee)
  const [search, setSearch] = useState("")
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [sortKey, setSortKey] = useState<SortKey>("name")
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc")
  const [pageSize, setPageSize] = useState(15)
  const [page, setPage] = useState(1)

  const [addOpen, setAddOpen] = useState(false)
  const [viewTarget, setViewTarget] = useState<SystemUser | null>(null)
  const [editTarget, setEditTarget] = useState<SystemUser | null>(null)
  const [form, setForm] = useState({
    name: "",
    mobileCode: "+855",
    mobileNumber: "",
    emailUser: "",
    emailDomain: "",
    id: "",
    password: "",
    confirmPassword: "",
    photoUrl: "" as string,
    idConfirmed: false,
  })
  const DIAL_CODES = ["+855", "+1", "+44", "+66", "+84", "+60", "+65", "+82", "+86", "+81"]

  const allRows: Row[] = useMemo(() => {
    const userRows: Row[] = users.map(u => ({ ...u, source: "user" }))
    const empRows: Row[] = employees
      .filter(e => e.subscribed)
      .map(e => ({
        id: `emp-${e.id}`,
        name: `${e.nameEn.given} ${e.nameEn.family}`.trim(),
        idEmail: e.email,
        mobileNo: e.mobileNo,
        email: e.email,
        role: "Employee" as UserRole,
        lastLogin: "—",
        status: e.status,
        source: "employee",
        empId: e.id,
      }))
    const seen = new Set<string>()
    const merged: Row[] = []
    for (const r of [...empRows, ...userRows]) {
      const key = r.idEmail.toLowerCase()
      if (seen.has(key)) continue
      seen.add(key)
      merged.push(r)
    }
    return merged
  }, [users, employees])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return allRows
      .filter(u => !q || [u.name, u.idEmail, u.mobileNo, u.email].some(v => v?.toLowerCase().includes(q)))
      .sort((a, b) => {
        const av = a[sortKey] ?? ""
        const bv = b[sortKey] ?? ""
        return sortDir === "asc" ? String(av).localeCompare(String(bv)) : String(bv).localeCompare(String(av))
      })
  }, [allRows, search, sortKey, sortDir])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const pageRows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize)

  function toggleSort(k: SortKey) {
    if (sortKey === k) setSortDir(d => d === "asc" ? "desc" : "asc")
    else { setSortKey(k); setSortDir("asc") }
  }

  function toggleRow(id: string, v: boolean) {
    setSelected(prev => {
      const next = new Set(prev)
      if (v) next.add(id); else next.delete(id)
      return next
    })
  }

  const allPageSelected = pageRows.length > 0 && pageRows.every(u => selected.has(u.id))

  function toggleAll(v: boolean) {
    setSelected(prev => {
      const next = new Set(prev)
      pageRows.forEach(u => { if (v) next.add(u.id); else next.delete(u.id) })
      return next
    })
  }

  function handleAdd() {
    if (!form.name.trim()) { toast.error(t("settings.userManagement.toasts.nameRequired")); return }
    if (!form.mobileNumber.trim()) { toast.error(t("settings.userManagement.toasts.mobileRequired")); return }
    if (!form.emailUser.trim() || !form.emailDomain.trim()) { toast.error(t("settings.userManagement.toasts.emailRequired")); return }
    if (!form.id.trim()) { toast.error(t("settings.userManagement.toasts.idRequired")); return }
    if (!editTarget && !form.idConfirmed) { toast.error(t("settings.userManagement.toasts.confirmId")); return }
    if (form.password !== form.confirmPassword) { toast.error(t("settings.userManagement.toasts.passwordsMismatch")); return }
    const payload = {
      name: form.name,
      idEmail: form.id,
      mobileNo: `${form.mobileCode} ${form.mobileNumber}`,
      email: `${form.emailUser}@${form.emailDomain}`,
      avatar: form.photoUrl || undefined,
    }
    if (editTarget) {
      updateUserInStore(editTarget.id, payload)
      toast.success(t("settings.userManagement.toasts.updated"))
    } else {
      addUserToStore({
        id: `u${Date.now()}`,
        ...payload,
        role: "User" as UserRole,
        lastLogin: "—",
        status: "Active",
      })
      toast.success(t("settings.userManagement.toasts.added"))
    }
    setAddOpen(false)
    setEditTarget(null)
  }

  function resetForm() {
    setForm({ name: "", mobileCode: "+855", mobileNumber: "", emailUser: "", emailDomain: "", id: "", password: "", confirmPassword: "", photoUrl: "", idConfirmed: false })
  }

  function openEdit(u: SystemUser) {
    const [emailUser, emailDomain] = (u.email || "").split("@")
    const match = u.mobileNo?.match(/^(\+\d+)\s*(.*)$/)
    setForm({
      name: u.name,
      mobileCode: match?.[1] ?? "+855",
      mobileNumber: match?.[2] ?? u.mobileNo ?? "",
      emailUser: emailUser ?? "",
      emailDomain: emailDomain ?? "",
      id: u.idEmail,
      password: "",
      confirmPassword: "",
      photoUrl: u.avatar ?? "",
      idConfirmed: true,
    })
    setEditTarget(u)
    setAddOpen(true)
  }

  async function handleDeleteOne(target: SystemUser) {
    const confirmed = await showConfirm(t("settings.userManagement.toasts.confirmDeleteOne"))
    if (!confirmed) return
    const row = allRows.find(r => r.id === target.id)
    if (row?.source === "employee" && row.empId) {
      updateEmployee(row.empId, { subscribed: false })
      toast.success(t("settings.userManagement.toasts.employeeUnsubscribed"))
    } else {
      removeUserFromStore(target.id)
      toast.success(t("settings.userManagement.toasts.deleted"))
    }
  }

  async function handleBulkDelete() {
    const confirmed = await showConfirm(t("settings.userManagement.toasts.confirmDeleteBulk"))
    if (!confirmed) return
    const rowsToDelete = allRows.filter(r => selected.has(r.id))
    let unsubscribed = 0
    let deleted = 0
    for (const r of rowsToDelete) {
      if (r.source === "employee" && r.empId) {
        updateEmployee(r.empId, { subscribed: false })
        unsubscribed += 1
      } else {
        removeUserFromStore(r.id)
        deleted += 1
      }
    }
    const parts: string[] = []
    if (deleted) parts.push(t("settings.userManagement.toasts.usersDeleted", { count: deleted }))
    if (unsubscribed) parts.push(t("settings.userManagement.toasts.employeesUnsubscribed", { count: unsubscribed }))
    toast.success(parts.join(" · "))
    setSelected(new Set())
  }

  function SortHeader({ label, k }: { label: string; k: SortKey }) {
    return (
      <button type="button" onClick={() => toggleSort(k)} className="flex items-center gap-1 font-semibold">
        {label}
        <ArrowUpDown className={`h-3 w-3 ${sortKey === k ? "text-gray-700" : "text-gray-300"}`} />
      </button>
    )
  }

  return (
    <div className="flex flex-col h-full">
      <PageHeader
        title={t("settings.userManagement.title")}
        className="border-b border-gray-200 pb-4 mb-4"
        action={
          <Button
            size="sm"
            className="w-24 bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white"
            onClick={() => { resetForm(); setEditTarget(null); setAddOpen(true) }}
          >
            {t("settings.userManagement.addUser")}
          </Button>
        }
      />

      <div className="flex items-center justify-between mb-4 shrink-0">
        <Button
          variant="outline"
          size="sm"
          disabled={selected.size === 0}
          className={cn(
            selected.size > 0
              ? "!text-red-600 hover:!text-red-600 border-red-200 hover:bg-red-50"
              : "!text-gray-400 hover:!text-gray-400 border-gray-200 hover:bg-transparent"
          )}
          onClick={handleBulkDelete}
        >
          <Trash2 className="h-4 w-4 mr-1" /> {t("common.delete")}{selected.size > 0 ? ` (${selected.size})` : ""}
        </Button>
        <div className="relative max-w-xs w-full">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
            placeholder={t("settings.userManagement.searchPlaceholder")}
            className="pl-8"
          />
        </div>
      </div>

      <div className="bg-white rounded-md border flex-1 min-h-0 overflow-hidden [&>div]:max-h-full [&>div]:overflow-y-auto">
        <Table className="border-separate border-spacing-0">
          <TableHeader className="sticky top-0 z-10">
            <TableRow className="bg-[#ecedef] hover:bg-[#ecedef] [&>th]:bg-[#ecedef] [&>th]:border-b [&>th]:border-gray-200">
              <TableHead className="h-11 w-10 text-xs font-semibold text-gray-700">
                <Checkbox checked={allPageSelected} onCheckedChange={(v) => toggleAll(!!v)} />
              </TableHead>
              <TableHead className="h-11 w-12 text-xs font-semibold text-gray-700"></TableHead>
              <TableHead className="h-11 text-xs font-semibold text-gray-700"><SortHeader label={t("settings.userManagement.colName")} k="name" /></TableHead>
              <TableHead className="h-11 text-xs font-semibold text-gray-700"><SortHeader label={t("settings.userManagement.colIdEmail")} k="idEmail" /></TableHead>
              <TableHead className="h-11 text-xs font-semibold text-gray-700"><SortHeader label={t("settings.userManagement.colMobileNo")} k="mobileNo" /></TableHead>
              <TableHead className="h-11 text-xs font-semibold text-gray-700"><SortHeader label={t("settings.userManagement.colEmail")} k="email" /></TableHead>
              <TableHead className="h-11 text-xs font-semibold text-gray-700"><SortHeader label={t("settings.userManagement.colUserType")} k="role" /></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className="[&_td]:border-b [&_td]:border-gray-100">
            {pageRows.map(u => (
              <TableRow key={u.id} className="cursor-pointer border-gray-100 hover:bg-[#f2f9ff]" onClick={() => setViewTarget(u)}>
                <TableCell className="py-3" onClick={(e) => e.stopPropagation()}>
                  <Checkbox
                    checked={selected.has(u.id)}
                    onCheckedChange={(v) => toggleRow(u.id, !!v)}
                  />
                </TableCell>
                <TableCell className="py-3">
                  <Avatar className="h-9 w-9">
                    {u.avatar && <AvatarImage src={u.avatar} alt={u.name} />}
                    <AvatarFallback className="bg-blue-50 text-blue-600">
                      <UserIcon className="h-4 w-4" />
                    </AvatarFallback>
                  </Avatar>
                </TableCell>
                <TableCell className="py-3 text-xs font-medium text-gray-800">{u.name}</TableCell>
                <TableCell className="py-3 text-xs text-gray-600">{u.idEmail}</TableCell>
                <TableCell className="py-3 text-xs text-gray-600">{u.mobileNo}</TableCell>
                <TableCell className="py-3 text-xs text-gray-600">{u.email}</TableCell>
                <TableCell className="py-3 text-xs text-gray-600">{u.role}</TableCell>
              </TableRow>
            ))}
            {pageRows.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-gray-400">
                  <div className="flex items-center justify-center h-[350px]">
                    <div className="leading-relaxed">
                      {t("settings.userManagement.emptyTitle")}
                      <br />
                      {t("settings.userManagement.emptyHintBefore")}<span className="text-[#0069B9]">{t("settings.userManagement.emptyHintAdd")}</span>{t("settings.userManagement.emptyHintAfter")}
                    </div>
                  </div>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {filtered.length > 0 && (
        <V1Pagination
          page={safePage}
          pageSize={pageSize}
          totalItems={filtered.length}
          onPageChange={setPage}
          onPageSizeChange={(s) => { setPageSize(s); setPage(1) }}
        />
      )}

      <Dialog open={addOpen} onOpenChange={(o) => { setAddOpen(o); if (!o) setEditTarget(null) }}>
        <DialogContent className="max-w-[700px]">
          <DialogHeader className="border-b pb-4 -mx-6 px-6"><DialogTitle>{editTarget ? t("settings.userManagement.dialog.editTitle") : t("settings.userManagement.addUser")}</DialogTitle></DialogHeader>

          <div className="grid grid-cols-[150px_1fr] gap-8 pt-2">
            <label className="relative flex flex-col items-center justify-center w-[150px] h-[178px] border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-gray-400 overflow-hidden">
              {form.photoUrl ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={form.photoUrl} alt="" className="object-cover w-full h-full" />
                  <button
                    type="button"
                    aria-label={t("settings.userManagement.removePhoto")}
                    className="absolute bottom-2 right-2 flex items-center justify-center h-7 w-7 rounded-full bg-white/90 shadow-sm hover:bg-red-50"
                    onClick={(e) => {
                      e.preventDefault()
                      e.stopPropagation()
                      setForm(prev => ({ ...prev, photoUrl: "" }))
                    }}
                  >
                    <Trash2 className="h-4 w-4 !text-red-600" />
                  </button>
                </>
              ) : (
                <>
                  <span className="text-sm text-[#0069B9]">{t("settings.userManagement.addPhoto")}</span>
                  <span className="absolute bottom-3 text-xs text-gray-400">{t("settings.userManagement.photoFileTypes")}</span>
                </>
              )}
              <input
                type="file"
                accept="image/jpeg,image/png"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (!f) return
                  if (!["image/jpeg", "image/png"].includes(f.type)) { toast.error(t("settings.userManagement.toasts.onlyJpgPng")); return }
                  setForm(prev => ({ ...prev, photoUrl: URL.createObjectURL(f) }))
                }}
              />
            </label>

            <div className="space-y-4">
              <div className="grid grid-cols-[120px_1fr] items-center gap-3">
                <Label className="text-sm">{t("settings.userManagement.fieldName")}<span className="text-red-500 ml-1">•</span></Label>
                <Input
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  placeholder={t("settings.userManagement.placeholderName")}
                />
              </div>

              <div className="grid grid-cols-[120px_auto_1fr] items-center gap-3">
                <Label className="text-sm">{t("settings.userManagement.fieldMobileNo")}<span className="text-red-500 ml-1">•</span></Label>
                <Select value={form.mobileCode} onValueChange={(v) => setForm(f => ({ ...f, mobileCode: v }))}>
                  <SelectTrigger className="w-20"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {DIAL_CODES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Input
                  value={form.mobileNumber}
                  onChange={e => setForm(f => ({ ...f, mobileNumber: e.target.value }))}
                  placeholder={t("settings.userManagement.placeholderMobileNo")}
                />
              </div>

              <div className="grid grid-cols-[120px_1fr_auto_1fr] items-center gap-3">
                <Label className="text-sm">{t("settings.userManagement.fieldEmail")}<span className="text-red-500 ml-1">•</span></Label>
                <Input
                  value={form.emailUser}
                  onChange={e => setForm(f => ({ ...f, emailUser: e.target.value }))}
                  placeholder={t("settings.userManagement.placeholderEmail")}
                />
                <span className="text-sm text-gray-500">@</span>
                <Input
                  value={form.emailDomain}
                  onChange={e => setForm(f => ({ ...f, emailDomain: e.target.value }))}
                  placeholder={t("settings.userManagement.placeholderEmail")}
                />
              </div>

              <div className="grid grid-cols-[120px_1fr_auto] items-center gap-3">
                <Label className="text-sm">{t("settings.userManagement.fieldId")}<span className="text-red-500 ml-1">•</span></Label>
                <Input
                  value={form.id}
                  onChange={e => setForm(f => ({ ...f, id: e.target.value, idConfirmed: false }))}
                  placeholder={t("settings.userManagement.placeholderId")}
                />
                <Button
                  variant="outline"
                  size="sm"
                  className="text-[#0069B9] border-blue-200 bg-blue-50 hover:bg-blue-100"
                  onClick={() => {
                    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.id)) {
                      toast.error(t("settings.userManagement.toasts.invalidEmailFormat"))
                      return
                    }
                    if (users.some(u => u.idEmail === form.id)) {
                      toast.error(t("settings.userManagement.toasts.idInUse"))
                      return
                    }
                    setForm(f => ({ ...f, idConfirmed: true }))
                    toast.success(t("settings.userManagement.toasts.idAvailable"))
                  }}
                >
                  {t("common.confirm")}
                </Button>
              </div>

              <div className="grid grid-cols-[120px_1fr] items-center gap-3">
                <Label className="text-sm flex items-center gap-1">
                  {t("settings.userManagement.fieldPassword")}
                  <span title={t("settings.userManagement.passwordHint")}>
                    <HelpCircle className="h-3.5 w-3.5 text-gray-400" />
                  </span>
                </Label>
                <Input
                  type="password"
                  value={form.password}
                  onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                  placeholder={t("settings.userManagement.placeholderPassword")}
                />
              </div>

              <div className="grid grid-cols-[120px_1fr] items-center gap-3">
                <Label className="text-sm whitespace-nowrap">{t("settings.userManagement.fieldConfirmPassword")}</Label>
                <Input
                  type="password"
                  value={form.confirmPassword}
                  onChange={e => setForm(f => ({ ...f, confirmPassword: e.target.value }))}
                  placeholder={t("settings.userManagement.placeholderPassword")}
                />
              </div>
            </div>
          </div>

          <DialogFooter className="sm:justify-end mt-4 gap-2">
            <Button variant="outline" className="px-8" onClick={() => setAddOpen(false)}>{t("common.cancel")}</Button>
            <Button className="bg-[#0069B9] hover:bg-[#0057A0] px-8 !text-white hover:!text-white" onClick={handleAdd}>{t("common.save")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!viewTarget} onOpenChange={(o) => !o && setViewTarget(null)}>
        <DialogContent className="max-w-[700px]">
          <DialogHeader className="border-b pb-4 -mx-6 px-6"><DialogTitle>{t("settings.userManagement.userDetail")}</DialogTitle></DialogHeader>
          {viewTarget && (
            <div className="grid grid-cols-[150px_1fr] gap-8 pt-2">
              <div className="relative flex flex-col items-center justify-center w-[150px] h-[178px] border-2 border-dashed border-gray-200 rounded-lg bg-gray-50 overflow-hidden">
                {viewTarget.avatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={viewTarget.avatar} alt={viewTarget.name} className="object-cover w-full h-full" />
                ) : (
                  <UserIcon className="h-12 w-12 text-gray-300" />
                )}
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-[120px_1fr] items-center gap-3">
                  <Label className="text-sm text-gray-500">{t("settings.userManagement.fieldName")}</Label>
                  <Input value={viewTarget.name} disabled className="bg-gray-100 text-gray-600 disabled:opacity-100 disabled:cursor-not-allowed" />
                </div>

                <div className="grid grid-cols-[120px_1fr] items-center gap-3">
                  <Label className="text-sm text-gray-500">{t("settings.userManagement.fieldMobileNo")}</Label>
                  <Input value={viewTarget.mobileNo} disabled className="bg-gray-100 text-gray-600 disabled:opacity-100 disabled:cursor-not-allowed" />
                </div>

                <div className="grid grid-cols-[120px_1fr] items-center gap-3">
                  <Label className="text-sm text-gray-500">{t("settings.userManagement.fieldEmail")}</Label>
                  <Input value={viewTarget.email} disabled className="bg-gray-100 text-gray-600 disabled:opacity-100 disabled:cursor-not-allowed" />
                </div>

                <div className="grid grid-cols-[120px_1fr] items-center gap-3">
                  <Label className="text-sm text-gray-500">{t("settings.userManagement.colIdEmail")}</Label>
                  <Input value={viewTarget.idEmail} disabled className="bg-gray-100 text-gray-600 disabled:opacity-100 disabled:cursor-not-allowed" />
                </div>

                <div className="grid grid-cols-[120px_1fr] items-center gap-3">
                  <Label className="text-sm text-gray-500">{t("settings.userManagement.colUserType")}</Label>
                  <Input value={viewTarget.role} disabled className="bg-gray-100 text-gray-600 disabled:opacity-100 disabled:cursor-not-allowed" />
                </div>
              </div>
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setViewTarget(null)}>{t("common.close")}</Button>
            <Button
              className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white"
              onClick={() => {
                if (!viewTarget) return
                const target = viewTarget
                setViewTarget(null)
                openEdit(target)
              }}
            >
              <Pencil className="h-4 w-4 mr-1" /> {t("common.edit")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  )
}
