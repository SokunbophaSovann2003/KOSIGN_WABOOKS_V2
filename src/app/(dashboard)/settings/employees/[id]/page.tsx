"use client"

import { useMemo, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { ArrowLeft, HelpCircle, Pencil } from "lucide-react"
import { toast } from "sonner"
import { useEmployeesStore } from "@/stores/employeesStore"
import { useUsersStore } from "@/stores/usersStore"
import { useTranslation } from "@/hooks/useTranslation"
import { cn } from "@/lib/utils"

export default function EmployeeDetailPage() {
  const { t } = useTranslation()
  const params = useParams()
  const router = useRouter()
  const employees = useEmployeesStore((s) => s.employees)
  const updateEmployee = useEmployeesStore((s) => s.updateEmployee)
  const hydrated = useEmployeesStore((s) => s._hasHydrated)
  const users = useUsersStore((s) => s.users)
  const emp = useMemo(() => employees.find(e => e.id === params.id), [employees, params.id])
  const [resetOpen, setResetOpen] = useState(false)
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [addAccountOpen, setAddAccountOpen] = useState(false)
  const [addForm, setAddForm] = useState({ id: "", password: "", confirmPassword: "", idConfirmed: false })
  const isSubscribed = emp?.subscribed ?? false
  const accountEmail = emp?.email ?? ""

  if (!hydrated) return <div className="text-center py-12 text-gray-400">Loading…</div>
  if (!emp) return <div className="text-center py-12 text-gray-500">{t("settings.editEmployee.notFound")}</div>

  const handleResetPassword = () => {
    if (!password) {
      toast.error("Please enter a new password.")
      return
    }
    if (password !== confirmPassword) {
      toast.error("Passwords do not match.")
      return
    }
    if (!emp) return
    updateEmployee(emp.id, { password, passwordResetAt: new Date().toISOString() })
    toast.success("Password reset successfully.")
    setResetOpen(false)
    setPassword("")
    setConfirmPassword("")
    setShowPassword(false)
  }

  const fullKh = `${emp.nameKh.family} ${emp.nameKh.given}`
  const fullEn = `${emp.nameEn.family} ${emp.nameEn.given}`
  const initials = `${emp.nameEn.given[0] ?? ""}${emp.nameEn.family[0] ?? ""}`.toUpperCase()

  return (
    <div className="pb-24">
      <div className="mb-6 flex items-start justify-between">
        <div>
          <Link href="/settings/employees" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-2">
            <ArrowLeft className="h-4 w-4" /> {t("settings.actions.back")}
          </Link>
          <h1 className="text-xl font-semibold text-gray-800">Employee Detail</h1>
          <p className="text-sm text-gray-500">{fullEn}</p>
        </div>
        <Button className="bg-[#0069B9] hover:bg-[#0057A0]" onClick={() => router.push(`/settings/employees/${emp.id}/edit`)}>
          <Pencil className="h-4 w-4 mr-1" /> Edit
        </Button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
        <div>
          <div className="bg-white rounded-lg border p-4 flex flex-col items-center">
            <Avatar className="h-48 w-48">
              {emp.photo && <AvatarImage src={emp.photo} alt={fullEn} />}
              <AvatarFallback className="text-4xl bg-blue-50 text-blue-600">{initials}</AvatarFallback>
            </Avatar>
            <p className="mt-4 text-base font-semibold text-gray-800">{fullEn}</p>
            <p className="text-sm font-khmer text-gray-500">{fullKh}</p>
            <Badge variant="outline" className={cn("mt-2 text-xs", emp.status === "Active" ? "bg-green-50 text-green-700 border-green-200" : "bg-gray-100 text-gray-500 border-gray-200")}>
              {emp.status}
            </Badge>
          </div>
        </div>

        <div className="xl:col-span-3 space-y-6">
          <Card>
            <CardHeader className="pb-3"><CardTitle className="text-sm">Personal Information</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm">
              <Field label="Full Name (Khmer)" value={fullKh} className="font-khmer" />
              <Field label="Full Name (English)" value={fullEn} />
              <Field label="Employee No." value={emp.employeeNo} />
              <Field label="Legal ID" value={`${emp.legalIdType} — ${emp.legalIdNumber}`} />
              <Field label="Gender" value={emp.gender} />
              <Field label="Date of Birth" value={emp.dateOfBirth} />
              <Field label="Nationality" value={emp.nationality} />
              <Field label="Position" value={emp.position} />
              <Field label="Department" value={emp.department} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3"><CardTitle className="text-sm">Contact Information</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm">
              <Field label="Office No." value={emp.officeNo || "—"} />
              <Field label="Mobile No." value={emp.mobileNo} />
              <Field label="Emergency No." value={emp.emergencyNo || "—"} />
              <Field label="Email" value={emp.email} />
              <Field label="Entry Date" value={emp.entryDate} />
              <Field label="Leave Date" value={emp.leaveDate || "—"} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3"><CardTitle className="text-sm">Address</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm">
              <Field label="Address Line 1" value={emp.address.line1} />
              <Field label="Address Line 2" value={emp.address.line2 || "—"} />
              <Field label="City" value={emp.address.city} />
              <Field label="Country" value={emp.address.country} />
            </CardContent>
          </Card>

          {isSubscribed ? (
            <Card>
              <CardHeader className="pb-3"><CardTitle className="text-sm">Account</CardTitle></CardHeader>
              <CardContent className="text-sm">
                <div className="grid grid-cols-[140px_1fr] items-center gap-y-4">
                  <p className="text-xs text-gray-500 font-medium">ID</p>
                  <p className="text-gray-800">{accountEmail}</p>
                  <div className="flex items-center gap-1 text-xs text-gray-500 font-medium">
                    Password
                    <HelpCircle className="h-3.5 w-3.5 text-gray-400" />
                  </div>
                  <div>
                    <Button variant="outline" onClick={() => setResetOpen(true)}>Reset Password</Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div>
              <Button
                variant="outline"
                className="text-[#0069B9] border-blue-200 hover:bg-blue-50"
                onClick={() => {
                  setAddForm({ id: "", password: "", confirmPassword: "", idConfirmed: false })
                  setAddAccountOpen(true)
                }}
              >
                + Add a WABOOKS account
              </Button>
            </div>
          )}
        </div>
      </div>

      <Dialog open={addAccountOpen} onOpenChange={setAddAccountOpen}>
        <DialogContent className="sm:max-w-[560px]">
          <DialogHeader>
            <DialogTitle>Add a WABOOKS Account</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-[140px_1fr_auto] items-center gap-3">
              <Label className="font-semibold">ID</Label>
              <Input
                value={addForm.id}
                onChange={(e) => setAddForm(f => ({ ...f, id: e.target.value, idConfirmed: false }))}
                placeholder="Please enter with the Email format."
              />
              <Button
                variant="outline"
                onClick={() => {
                  const id = addForm.id.trim().toLowerCase()
                  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(id)) {
                    toast.error("Please enter a valid email format.")
                    return
                  }
                  const usedByUser = users.some(u => u.idEmail.toLowerCase() === id)
                  const usedByEmployee = employees.some(e => e.id !== emp.id && e.subscribed && e.email.toLowerCase() === id)
                  if (usedByUser || usedByEmployee) {
                    toast.error("This email is already linked to a WABOOKS account.")
                    setAddForm(f => ({ ...f, idConfirmed: false }))
                    return
                  }
                  setAddForm(f => ({ ...f, idConfirmed: true }))
                  toast.success("ID is available.")
                }}
              >
                Confirm
              </Button>
            </div>
            <div className="grid grid-cols-[140px_1fr_auto] items-center gap-3">
              <Label className="font-semibold flex items-center gap-1">
                Password
                <span title="Use 8+ chars with letters, numbers & symbols">
                  <HelpCircle className="h-3.5 w-3.5 text-gray-400" />
                </span>
              </Label>
              <Input
                type="password"
                value={addForm.password}
                onChange={(e) => setAddForm(f => ({ ...f, password: e.target.value }))}
                placeholder="Please enter a password."
              />
              <span />
            </div>
            <div className="grid grid-cols-[140px_1fr_auto] items-center gap-3">
              <Label className="font-semibold">Confirm Password</Label>
              <Input
                type="password"
                value={addForm.confirmPassword}
                onChange={(e) => setAddForm(f => ({ ...f, confirmPassword: e.target.value }))}
                placeholder="Please enter a password."
              />
              <span />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddAccountOpen(false)}>Cancel</Button>
            <Button
              className="bg-[#0069B9] hover:bg-[#0057A0]"
              onClick={() => {
                if (!addForm.id.trim() || !addForm.idConfirmed) { toast.error("Please confirm the ID."); return }
                if (!addForm.password.trim()) { toast.error("Please enter a password."); return }
                if (addForm.password !== addForm.confirmPassword) { toast.error("Passwords do not match."); return }
                if (!emp) return
                updateEmployee(emp.id, {
                  subscribed: true,
                  email: addForm.id,
                  password: addForm.password,
                  passwordResetAt: new Date().toISOString(),
                })
                setAddAccountOpen(false)
                toast.success("WABOOKS account created. Employee is now Subscribed.")
              }}
            >
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={resetOpen} onOpenChange={(o) => { setResetOpen(o); if (!o) { setPassword(""); setConfirmPassword(""); setShowPassword(false) } }}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>Reset Password</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>ID</Label>
              <p className="text-sm text-gray-800">{accountEmail}</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-password">Password</Label>
              <Input
                id="new-password"
                type={showPassword ? "text" : "password"}
                placeholder="Please enter a new password."
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm-password">Confirm Password</Label>
              <Input
                id="confirm-password"
                type={showPassword ? "text" : "password"}
                placeholder="Please enter a password."
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-2">
              <Checkbox
                id="show-password"
                checked={showPassword}
                onCheckedChange={(c) => setShowPassword(c === true)}
              />
              <Label htmlFor="show-password" className="text-sm font-normal cursor-pointer">Show Password</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setResetOpen(false)}>Cancel</Button>
            <Button className="bg-[#0069B9] hover:bg-[#0057A0]" onClick={handleResetPassword}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function Field({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div>
      <p className="text-xs text-gray-400">{label}</p>
      <p className={cn("mt-1 text-gray-800", className)}>{value}</p>
    </div>
  )
}
