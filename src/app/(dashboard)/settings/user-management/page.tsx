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
import { useConfirmStore } from "@/stores/confirmStore"
import { useTranslation } from "@/hooks/useTranslation"
import { ArrowUpDown, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, HelpCircle, Info, Search, Trash2, UserIcon } from "lucide-react"
import { type SystemUser, type UserRole } from "@/lib/mockData/users.mock"
import { useUsersStore } from "@/stores/usersStore"
import { useEmployeesStore } from "@/stores/employeesStore"
import { toast } from "sonner"

type SortKey = "name" | "idEmail" | "mobileNo" | "email" | "role"
const PAGE_SIZE_OPTIONS = [15, 25, 50]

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
    if (!form.name.trim()) { toast.error("Name is required."); return }
    if (!form.mobileNumber.trim()) { toast.error("Mobile No. is required."); return }
    if (!form.emailUser.trim() || !form.emailDomain.trim()) { toast.error("Email is required."); return }
    if (!form.id.trim()) { toast.error("ID is required."); return }
    if (!editTarget && !form.idConfirmed) { toast.error("Please confirm the ID."); return }
    if (form.password !== form.confirmPassword) { toast.error("Passwords do not match."); return }
    const payload = {
      name: form.name,
      idEmail: form.id,
      mobileNo: `${form.mobileCode} ${form.mobileNumber}`,
      email: `${form.emailUser}@${form.emailDomain}`,
      avatar: form.photoUrl || undefined,
    }
    if (editTarget) {
      updateUserInStore(editTarget.id, payload)
      toast.success("User updated")
    } else {
      addUserToStore({
        id: `u${Date.now()}`,
        ...payload,
        role: "User" as UserRole,
        lastLogin: "—",
        status: "Active",
      })
      toast.success("User added")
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
    const confirmed = await showConfirm("Would you like to delete this user?")
    if (!confirmed) return
    const row = allRows.find(r => r.id === target.id)
    if (row?.source === "employee" && row.empId) {
      updateEmployee(row.empId, { subscribed: false })
      toast.success("Employee unsubscribed. Moved to Non-Subscribed.")
    } else {
      removeUserFromStore(target.id)
      toast.success("User deleted")
    }
  }

  async function handleBulkDelete() {
    const confirmed = await showConfirm("Would you like to delete the selected user(s)?")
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
    if (deleted) parts.push(`${deleted} user(s) deleted`)
    if (unsubscribed) parts.push(`${unsubscribed} employee(s) unsubscribed`)
    toast.success(parts.join(" · "))
    setSelected(new Set())
  }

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
      <div className="flex items-start justify-between mb-2">
        <PageHeader title={t("settings.userManagement.title")} />
        <Button
          size="sm"
          className="bg-[#0069B9] hover:bg-[#0057A0]"
          onClick={() => { resetForm(); setEditTarget(null); setAddOpen(true) }}
        >
          Add a User
        </Button>
      </div>

      <p className="text-sm text-gray-500 mb-4 flex items-center gap-1.5">
        <Info className="h-4 w-4 text-gray-400" />
        Add and Manage Non-employee Users
      </p>

      <div className="flex items-center justify-between mb-3">
        <Button
          variant="outline"
          size="sm"
          disabled={selected.size === 0}
          className="text-red-600 border-red-200 hover:bg-red-50 disabled:opacity-50"
          onClick={handleBulkDelete}
        >
          <Trash2 className="h-4 w-4 mr-1" /> Delete{selected.size > 0 ? ` (${selected.size})` : ""}
        </Button>
        <div className="relative max-w-xs w-full">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
            placeholder="Search"
            className="pl-8"
          />
        </div>
      </div>

      <div className="bg-white rounded-lg border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-gray-50 hover:bg-gray-50">
              <TableHead className="w-10">
                <Checkbox checked={allPageSelected} onCheckedChange={(v) => toggleAll(!!v)} />
              </TableHead>
              <TableHead className="w-12"></TableHead>
              <TableHead><SortHeader label="Name" k="name" /></TableHead>
              <TableHead><SortHeader label="ID (Email)" k="idEmail" /></TableHead>
              <TableHead><SortHeader label="Mobile No." k="mobileNo" /></TableHead>
              <TableHead><SortHeader label="Email" k="email" /></TableHead>
              <TableHead><SortHeader label="User Type" k="role" /></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pageRows.map(u => (
              <TableRow key={u.id} className="cursor-pointer hover:bg-gray-50" onClick={() => setViewTarget(u)}>
                <TableCell onClick={(e) => e.stopPropagation()}>
                  <Checkbox
                    checked={selected.has(u.id)}
                    onCheckedChange={(v) => toggleRow(u.id, !!v)}
                  />
                </TableCell>
                <TableCell>
                  <Avatar className="h-8 w-8">
                    {u.avatar && <AvatarImage src={u.avatar} alt={u.name} />}
                    <AvatarFallback className="bg-gray-100 text-gray-400">
                      <UserIcon className="h-4 w-4" />
                    </AvatarFallback>
                  </Avatar>
                </TableCell>
                <TableCell className="text-sm font-medium">{u.name}</TableCell>
                <TableCell className="text-sm text-gray-600">{u.idEmail}</TableCell>
                <TableCell className="text-sm">{u.mobileNo}</TableCell>
                <TableCell className="text-sm text-gray-600">{u.email}</TableCell>
                <TableCell className="text-sm">{u.role}</TableCell>
              </TableRow>
            ))}
            {pageRows.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-gray-400 py-10">No users found.</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center justify-between mt-3">
        <Select value={String(pageSize)} onValueChange={(v) => { setPageSize(Number(v)); setPage(1) }}>
          <SelectTrigger className="w-20"><SelectValue /></SelectTrigger>
          <SelectContent>
            {PAGE_SIZE_OPTIONS.map(n => <SelectItem key={n} value={String(n)}>{n}</SelectItem>)}
          </SelectContent>
        </Select>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" className="h-[30px] w-8" disabled={safePage === 1} onClick={() => setPage(1)}><ChevronsLeft className="h-4 w-4" /></Button>
          <Button variant="ghost" size="icon" className="h-[30px] w-8" disabled={safePage === 1} onClick={() => setPage(p => Math.max(1, p - 1))}><ChevronLeft className="h-4 w-4" /></Button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map(n => (
            <Button
              key={n}
              variant={n === safePage ? "default" : "ghost"}
              size="icon"
              className={`h-[30px] w-8 ${n === safePage ? "bg-[#0069B9] hover:bg-[#0057A0]" : ""}`}
              onClick={() => setPage(n)}
            >
              {n}
            </Button>
          ))}
          <Button variant="ghost" size="icon" className="h-[30px] w-8" disabled={safePage === totalPages} onClick={() => setPage(p => Math.min(totalPages, p + 1))}><ChevronRight className="h-4 w-4" /></Button>
          <Button variant="ghost" size="icon" className="h-[30px] w-8" disabled={safePage === totalPages} onClick={() => setPage(totalPages)}><ChevronsRight className="h-4 w-4" /></Button>
        </div>
      </div>

      <Dialog open={addOpen} onOpenChange={(o) => { setAddOpen(o); if (!o) setEditTarget(null) }}>
        <DialogContent className="max-w-3xl">
          <DialogHeader><DialogTitle>{editTarget ? "Edit User" : "Add a User"}</DialogTitle></DialogHeader>

          <div className="grid grid-cols-[200px_1fr] gap-8 pt-2">
            <label className="flex flex-col items-center justify-center h-52 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-gray-400 overflow-hidden">
              {form.photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={form.photoUrl} alt="" className="object-cover w-full h-full" />
              ) : (
                <>
                  <span className="text-sm text-[#0069B9]">Add a Photo +</span>
                  <span className="text-xs text-gray-400 mt-12">JPG, PNG File</span>
                </>
              )}
              <input
                type="file"
                accept="image/jpeg,image/png"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (!f) return
                  if (!["image/jpeg", "image/png"].includes(f.type)) { toast.error("Only JPG or PNG files."); return }
                  setForm(prev => ({ ...prev, photoUrl: URL.createObjectURL(f) }))
                }}
              />
            </label>

            <div className="space-y-4">
              <div className="grid grid-cols-[120px_1fr] items-center gap-3">
                <Label className="text-sm">Name<span className="text-red-500 ml-1">•</span></Label>
                <Input
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="Enter a Name"
                />
              </div>

              <div className="grid grid-cols-[120px_auto_1fr] items-center gap-3">
                <Label className="text-sm">Mobile No.<span className="text-red-500 ml-1">•</span></Label>
                <Select value={form.mobileCode} onValueChange={(v) => setForm(f => ({ ...f, mobileCode: v }))}>
                  <SelectTrigger className="w-28"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {DIAL_CODES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Input
                  value={form.mobileNumber}
                  onChange={e => setForm(f => ({ ...f, mobileNumber: e.target.value }))}
                  placeholder="Enter Mobile No."
                />
              </div>

              <div className="grid grid-cols-[120px_1fr_auto_1fr] items-center gap-3">
                <Label className="text-sm">Email<span className="text-red-500 ml-1">•</span></Label>
                <Input
                  value={form.emailUser}
                  onChange={e => setForm(f => ({ ...f, emailUser: e.target.value }))}
                  placeholder="Enter Email"
                />
                <span className="text-sm text-gray-500">@</span>
                <Input
                  value={form.emailDomain}
                  onChange={e => setForm(f => ({ ...f, emailDomain: e.target.value }))}
                  placeholder="Enter Email"
                />
              </div>

              <div className="grid grid-cols-[120px_1fr_auto] items-center gap-3">
                <Label className="text-sm">ID<span className="text-red-500 ml-1">•</span></Label>
                <Input
                  value={form.id}
                  onChange={e => setForm(f => ({ ...f, id: e.target.value, idConfirmed: false }))}
                  placeholder="Please enter with the Email format."
                />
                <Button
                  variant="outline"
                  size="sm"
                  className="text-[#0069B9] border-blue-200 bg-blue-50 hover:bg-blue-100"
                  onClick={() => {
                    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.id)) {
                      toast.error("Please enter a valid email format.")
                      return
                    }
                    if (users.some(u => u.idEmail === form.id)) {
                      toast.error("This ID is already in use.")
                      return
                    }
                    setForm(f => ({ ...f, idConfirmed: true }))
                    toast.success("ID is available.")
                  }}
                >
                  Confirm
                </Button>
              </div>

              <div className="grid grid-cols-[120px_1fr] items-center gap-3">
                <Label className="text-sm flex items-center gap-1">
                  Password
                  <span title="Use 8+ chars with letters, numbers & symbols">
                    <HelpCircle className="h-3.5 w-3.5 text-gray-400" />
                  </span>
                </Label>
                <Input
                  type="password"
                  value={form.password}
                  onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                  placeholder="Please enter a password."
                />
              </div>

              <div className="grid grid-cols-[120px_1fr] items-center gap-3">
                <Label className="text-sm">Confirm Password</Label>
                <Input
                  type="password"
                  value={form.confirmPassword}
                  onChange={e => setForm(f => ({ ...f, confirmPassword: e.target.value }))}
                  placeholder="Please enter a password."
                />
              </div>
            </div>
          </div>

          <DialogFooter className="sm:justify-center mt-4 gap-2">
            <Button variant="outline" className="px-8" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button className="bg-[#0069B9] hover:bg-[#0057A0] px-8" onClick={handleAdd}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!viewTarget} onOpenChange={(o) => !o && setViewTarget(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>User Detail</DialogTitle></DialogHeader>
          {viewTarget && (
            <div className="flex gap-6 pt-2">
              <Avatar className="h-24 w-24">
                {viewTarget.avatar && <AvatarImage src={viewTarget.avatar} alt={viewTarget.name} />}
                <AvatarFallback className="bg-gray-100 text-gray-400">
                  <UserIcon className="h-10 w-10" />
                </AvatarFallback>
              </Avatar>
              <dl className="flex-1 grid grid-cols-[110px_1fr] gap-y-2 text-sm">
                <dt className="text-gray-500">Name</dt><dd className="font-medium">{viewTarget.name}</dd>
                <dt className="text-gray-500">ID (Email)</dt><dd>{viewTarget.idEmail}</dd>
                <dt className="text-gray-500">Mobile No.</dt><dd>{viewTarget.mobileNo}</dd>
                <dt className="text-gray-500">Email</dt><dd>{viewTarget.email}</dd>
                <dt className="text-gray-500">User Type</dt><dd>{viewTarget.role}</dd>
              </dl>
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setViewTarget(null)}>Close</Button>
            <Button
              variant="outline"
              className="text-red-600 border-red-200 hover:bg-red-50"
              onClick={() => {
                if (!viewTarget) return
                const target = viewTarget
                setViewTarget(null)
                handleDeleteOne(target)
              }}
            >
              <Trash2 className="h-4 w-4 mr-1" /> Delete
            </Button>
            {viewTarget && allRows.find(r => r.id === viewTarget.id)?.source === "user" && (
              <Button
                className="bg-[#0069B9] hover:bg-[#0057A0]"
                onClick={() => {
                  if (!viewTarget) return
                  const target = viewTarget
                  setViewTarget(null)
                  openEdit(target)
                }}
              >
                Edit
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  )
}
