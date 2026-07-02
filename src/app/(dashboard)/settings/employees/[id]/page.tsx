"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import Image from "next/image"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { DatePicker } from "@/components/shared/DatePicker"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { ArrowLeft, HelpCircle, Plus, Trash2 } from "lucide-react"
import { toast } from "@/lib/ui/app-toast"
import { useEmployeesStore } from "@/stores/employeesStore"
import { useUsersStore } from "@/stores/usersStore"
import { useTranslation } from "@/hooks/useTranslation"
import { Row, PhoneCodeSelect, splitPhone, splitEmail, dmyToISO, isoToDMY } from "@/components/settings/employee-form-parts"

interface EditForm {
  familyNameKh: string; givenNameKh: string
  familyNameEn: string; givenNameEn: string
  employeeNo: string
  legalIdType: string; legalIdNumber: string
  gender: "Male" | "Female"
  dateOfBirth: string; nationality: string
  position: string
  officeCode: string; officeNo: string
  mobileCode: string; mobileNo: string
  emergencyCode: string; emergencyNo: string
  emailUser: string; emailDomain: string
  entryDate: string; leaveDate: string; hasLeaveDate: boolean
  address1: string; address2: string; city: string; country: string
}

export default function EditEmployeePage() {
  const { t } = useTranslation()
  const params = useParams()
  const router = useRouter()
  const employees = useEmployeesStore((s) => s.employees)
  const updateEmployee = useEmployeesStore((s) => s.updateEmployee)
  const hydrated = useEmployeesStore((s) => s._hasHydrated)
  const users = useUsersStore((s) => s.users)
  const emp = useMemo(() => employees.find(e => e.id === params.id), [employees, params.id])

  const [form, setForm] = useState<EditForm | null>(null)
  const [photoUrl, setPhotoUrl] = useState<string | null>(null)
  const [autoNo, setAutoNo] = useState(false)
  const photoInputRef = useRef<HTMLInputElement>(null)

  // Account dialogs
  const [resetOpen, setResetOpen] = useState(false)
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [addAccountOpen, setAddAccountOpen] = useState(false)
  const [addForm, setAddForm] = useState({ id: "", password: "", confirmPassword: "", idConfirmed: false })

  useEffect(() => {
    if (!emp) return
    const office = splitPhone(emp.officeNo)
    const mobile = splitPhone(emp.mobileNo)
    const emergency = splitPhone(emp.emergencyNo)
    const email = splitEmail(emp.email)
    setForm({
      familyNameKh: emp.nameKh.family, givenNameKh: emp.nameKh.given,
      familyNameEn: emp.nameEn.family, givenNameEn: emp.nameEn.given,
      employeeNo: emp.employeeNo,
      legalIdType: emp.legalIdType, legalIdNumber: emp.legalIdNumber,
      gender: emp.gender,
      dateOfBirth: dmyToISO(emp.dateOfBirth), nationality: emp.nationality,
      position: emp.position,
      officeCode: office.code, officeNo: office.number,
      mobileCode: mobile.code, mobileNo: mobile.number,
      emergencyCode: emergency.code, emergencyNo: emergency.number,
      emailUser: email.user, emailDomain: email.domain,
      entryDate: dmyToISO(emp.entryDate), leaveDate: dmyToISO(emp.leaveDate), hasLeaveDate: !!emp.leaveDate,
      address1: emp.address.line1, address2: emp.address.line2,
      city: emp.address.city, country: emp.address.country,
    })
    setPhotoUrl(emp.photo ?? null)
  }, [emp])

  if (!hydrated) return <div className="text-center py-12 text-gray-400">{t("common.loading")}</div>
  if (!emp) return <div className="text-center py-12 text-gray-500">{t("settings.editEmployee.notFound")}</div>
  if (!form) return <div className="text-center py-12 text-gray-400">{t("common.loading")}</div>

  const update = <K extends keyof EditForm>(key: K, value: EditForm[K]) =>
    setForm(prev => prev ? { ...prev, [key]: value } : prev)

  const initials = `${form.givenNameEn[0] ?? ""}${form.familyNameEn[0] ?? ""}`.toUpperCase()

  const handlePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 2 * 1024 * 1024) { toast.error(t("settings.addEmployee.toasts.fileTooLarge")); return }
    if (!["image/png", "image/jpeg"].includes(file.type)) { toast.error(t("settings.addEmployee.toasts.onlyPngJpg")); return }
    const reader = new FileReader()
    reader.onload = () => { if (typeof reader.result === "string") setPhotoUrl(reader.result) }
    reader.readAsDataURL(file)
  }

  const handleUpdate = () => {
    const errors: string[] = []
    if (!form.familyNameKh.trim() || !form.givenNameKh.trim()) errors.push(t("settings.addEmployee.fields.nameKh"))
    if (!form.familyNameEn.trim() || !form.givenNameEn.trim()) errors.push(t("settings.addEmployee.fields.nameEn"))
    if (!form.legalIdNumber.trim()) errors.push(t("settings.addEmployee.fields.legalId"))
    if (!form.dateOfBirth) errors.push(t("settings.addEmployee.fields.dateOfBirth"))
    if (!form.mobileNo.trim()) errors.push(t("settings.addEmployee.fields.mobileNo"))
    if (!form.emailUser.trim() || !form.emailDomain.trim()) errors.push(t("settings.addEmployee.fields.email"))
    if (errors.length > 0) { toast.error(t("settings.addEmployee.toasts.required") + ": " + errors.join(", ")); return }

    const hasLeave = form.hasLeaveDate && !!form.leaveDate
    updateEmployee(emp.id, {
      nameKh: { family: form.familyNameKh.trim(), given: form.givenNameKh.trim() },
      nameEn: { family: form.familyNameEn.trim(), given: form.givenNameEn.trim() },
      employeeNo: form.employeeNo.trim(),
      legalIdType: form.legalIdType,
      legalIdNumber: form.legalIdNumber.trim(),
      gender: form.gender,
      dateOfBirth: isoToDMY(form.dateOfBirth),
      nationality: form.nationality,
      position: form.position.trim(),
      officeNo: form.officeNo.trim() ? `${form.officeCode} ${form.officeNo.trim()}` : "",
      mobileNo: `${form.mobileCode} ${form.mobileNo.trim()}`,
      emergencyNo: form.emergencyNo.trim() ? `${form.emergencyCode} ${form.emergencyNo.trim()}` : "",
      email: `${form.emailUser.trim()}@${form.emailDomain.trim()}`,
      entryDate: isoToDMY(form.entryDate),
      leaveDate: hasLeave ? isoToDMY(form.leaveDate) : "",
      status: hasLeave ? "Inactive" : "Active",
      address: {
        line1: form.address1.trim(), line2: form.address2.trim(),
        city: form.city, country: form.country,
      },
      photo: photoUrl ?? undefined,
    })
    toast.success(t("settings.editEmployee.toasts.updated"))
    router.push("/settings/employees")
  }

  const handleResetPassword = () => {
    if (!password) { toast.error(t("settings.editEmployee.account.enterNewPassword")); return }
    if (password !== confirmPassword) { toast.error(t("settings.editEmployee.account.passwordsNoMatch")); return }
    updateEmployee(emp.id, { password, passwordResetAt: new Date().toISOString() })
    toast.success(t("settings.editEmployee.account.resetSuccess"))
    setResetOpen(false); setPassword(""); setConfirmPassword(""); setShowPassword(false)
  }

  return (
    <div className="pb-8">
      <div className="mb-6 pb-4 border-b border-gray-200 flex items-start justify-between">
        <div>
          <Link href="/settings/employees" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-2">
            <ArrowLeft className="h-4 w-4" /> {t("settings.actions.back")}
          </Link>
          <h1 className="text-xl font-semibold text-gray-800">{t("settings.editEmployee.title")}</h1>
        </div>
        <p className="text-sm text-gray-400 pt-1">
          {t("settings.addEmployee.required").split("*").map((part, i) => (
            <span key={i}>{i > 0 && <span className="text-red-500">*</span>}{part}</span>
          ))}
        </p>
      </div>

      <div>
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Photo */}
          <div className="shrink-0">
            <input ref={photoInputRef} type="file" accept="image/png,image/jpeg" className="hidden" onChange={handlePhoto} />
            {photoUrl ? (
              <div className="relative w-[150px] h-[178px] rounded-lg border border-gray-200 overflow-hidden">
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  className="block w-full h-full"
                  aria-label={t("settings.editEmployee.changePhoto")}
                >
                  <Image src={photoUrl} alt={initials} width={150} height={178} className="object-cover h-full w-full" unoptimized />
                </button>
                <button
                  type="button"
                  onClick={() => { setPhotoUrl(null); if (photoInputRef.current) photoInputRef.current.value = "" }}
                  aria-label={t("settings.editEmployee.removePhoto")}
                  className="absolute bottom-2 right-2 flex h-7 w-7 items-center justify-center rounded-full border border-gray-200 bg-white !text-red-600 shadow-sm hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4 !text-red-600" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                className="w-[150px] h-[178px] rounded-lg border border-dashed border-gray-300 flex flex-col items-center bg-white cursor-pointer hover:border-blue-400 hover:bg-blue-50/40 overflow-hidden"
              >
                <span className="flex-1 flex items-center justify-center text-sm font-medium text-blue-600">
                  {t("settings.addEmployee.fields.photo")} +
                </span>
                <span className="text-xs font-medium text-gray-400 pb-4">{t("settings.addEmployee.fields.photoHint")}</span>
              </button>
            )}
          </div>

          {/* Form */}
          <div className="flex-1 max-w-3xl">
            <Row label={t("settings.addEmployee.fields.nameKh")} required>
              <div className="grid grid-cols-2 gap-3">
                <Input placeholder={t("settings.addEmployee.fields.familyName")} value={form.familyNameKh} onChange={e => update("familyNameKh", e.target.value)} className="font-khmer" />
                <Input placeholder={t("settings.addEmployee.fields.givenName")} value={form.givenNameKh} onChange={e => update("givenNameKh", e.target.value)} className="font-khmer" />
              </div>
            </Row>
            <Row label={t("settings.addEmployee.fields.nameEn")} required>
              <div className="grid grid-cols-2 gap-3">
                <Input placeholder={t("settings.addEmployee.fields.familyName")} value={form.familyNameEn} onChange={e => update("familyNameEn", e.target.value)} />
                <Input placeholder={t("settings.addEmployee.fields.givenName")} value={form.givenNameEn} onChange={e => update("givenNameEn", e.target.value)} />
              </div>
            </Row>
            <Row label={t("settings.addEmployee.fields.employeeNo")} required>
              <div className="flex items-center gap-4">
                <Input
                  value={form.employeeNo}
                  onChange={e => update("employeeNo", e.target.value)}
                  className="flex-1"
                  disabled={autoNo}
                />
                <div className="flex items-center gap-1.5 shrink-0">
                  <Checkbox id="autoNo" checked={autoNo} onCheckedChange={v => setAutoNo(!!v)} />
                  <Label htmlFor="autoNo" className="font-normal">{t("settings.addEmployee.fields.auto")}</Label>
                </div>
              </div>
            </Row>
            <Row label={t("settings.addEmployee.fields.legalId")} required>
              <div className="flex gap-2">
                <Select value={form.legalIdType} onValueChange={v => update("legalIdType", v)}>
                  <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="National ID">{t("settings.addEmployee.fields.nationalId")}</SelectItem>
                    <SelectItem value="Passport">{t("settings.addEmployee.fields.passport")}</SelectItem>
                  </SelectContent>
                </Select>
                <Input placeholder={t("settings.addEmployee.fields.idNumber")} className="flex-1" value={form.legalIdNumber} onChange={e => update("legalIdNumber", e.target.value)} />
              </div>
            </Row>
            <Row label={t("settings.addEmployee.fields.gender")} required>
              <RadioGroup value={form.gender} onValueChange={v => update("gender", v as "Male" | "Female")} className="flex gap-6 pt-1">
                <div className="flex items-center gap-2"><RadioGroupItem value="Male" id="m" /><Label htmlFor="m" className="font-normal">{t("settings.addEmployee.fields.male")}</Label></div>
                <div className="flex items-center gap-2"><RadioGroupItem value="Female" id="f" /><Label htmlFor="f" className="font-normal">{t("settings.addEmployee.fields.female")}</Label></div>
              </RadioGroup>
            </Row>
            <Row label={t("settings.addEmployee.fields.dateOfBirth")} required>
              <DatePicker value={form.dateOfBirth} onChange={(v) => update("dateOfBirth", v)} className="w-56" />
            </Row>
            <Row label={t("settings.addEmployee.fields.nationality")} required>
              <Select value={form.nationality} onValueChange={v => update("nationality", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Cambodian">{t("settings.addEmployee.fields.cambodian")}</SelectItem>
                  <SelectItem value="Thai">{t("settings.addEmployee.fields.thai")}</SelectItem>
                  <SelectItem value="Vietnamese">{t("settings.addEmployee.fields.vietnamese")}</SelectItem>
                  <SelectItem value="Other">{t("settings.addEmployee.fields.other")}</SelectItem>
                </SelectContent>
              </Select>
            </Row>
            <Row label={t("settings.addEmployee.fields.position")}>
              <Input placeholder={t("settings.addEmployee.fields.positionPlaceholder")} value={form.position} onChange={e => update("position", e.target.value)} />
            </Row>
            <Row label={t("settings.addEmployee.fields.officeNo")}>
              <div className="flex gap-2">
                <PhoneCodeSelect value={form.officeCode} onChange={v => update("officeCode", v)} />
                <Input placeholder={t("settings.addEmployee.fields.number")} className="flex-1" value={form.officeNo} onChange={e => update("officeNo", e.target.value)} />
              </div>
            </Row>
            <Row label={t("settings.addEmployee.fields.mobileNo")} required>
              <div className="flex gap-2">
                <PhoneCodeSelect value={form.mobileCode} onChange={v => update("mobileCode", v)} />
                <Input placeholder={t("settings.addEmployee.fields.number")} className="flex-1" value={form.mobileNo} onChange={e => update("mobileNo", e.target.value)} />
              </div>
            </Row>
            <Row label={t("settings.addEmployee.fields.emergencyNo")}>
              <div className="flex gap-2">
                <PhoneCodeSelect value={form.emergencyCode} onChange={v => update("emergencyCode", v)} />
                <Input placeholder={t("settings.addEmployee.fields.number")} className="flex-1" value={form.emergencyNo} onChange={e => update("emergencyNo", e.target.value)} />
              </div>
            </Row>
            <Row label={t("settings.addEmployee.fields.email")} required>
              <div className="flex items-center gap-2">
                <Input placeholder={t("settings.addEmployee.fields.emailUserPlaceholder")} className="flex-1" value={form.emailUser} onChange={e => update("emailUser", e.target.value)} />
                <span className="text-sm text-gray-400">@</span>
                <Input placeholder={t("settings.addEmployee.fields.emailDomainPlaceholder")} className="flex-1" value={form.emailDomain} onChange={e => update("emailDomain", e.target.value)} />
              </div>
            </Row>
            <Row label={t("settings.addEmployee.fields.entryDate")}>
              <div className="flex flex-wrap items-center gap-4">
                <DatePicker value={form.entryDate} onChange={(v) => update("entryDate", v)} className="w-56" />
                <div className="flex items-center gap-2">
                  <Checkbox id="leaveDate" checked={form.hasLeaveDate} onCheckedChange={v => update("hasLeaveDate", !!v)} />
                  <Label htmlFor="leaveDate" className="font-normal">{t("settings.addEmployee.fields.leaveDate")}</Label>
                </div>
                {form.hasLeaveDate && (
                  <DatePicker value={form.leaveDate} onChange={(v) => update("leaveDate", v)} className="w-56" />
                )}
              </div>
            </Row>
            <Row label={t("settings.addEmployee.sections.address")} alignTop>
              <div className="space-y-3">
                <Input placeholder={t("settings.addEmployee.fields.address1Placeholder")} value={form.address1} onChange={e => update("address1", e.target.value)} />
                <Input placeholder={t("settings.addEmployee.fields.address2Placeholder")} value={form.address2} onChange={e => update("address2", e.target.value)} />
                <div className="grid grid-cols-2 gap-3">
                  <Input value={form.city} onChange={e => update("city", e.target.value)} />
                  <Select value={form.country} onValueChange={v => update("country", v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Cambodia">{t("settings.addEmployee.fields.cambodia")}</SelectItem>
                      <SelectItem value="Thailand">{t("settings.addEmployee.fields.thailand")}</SelectItem>
                      <SelectItem value="Vietnam">{t("settings.addEmployee.fields.vietnam")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </Row>

            {/* WeBOOKS Account */}
            {emp.subscribed ? (
              <div>
                <div className="grid grid-cols-1 sm:grid-cols-[160px_1fr] sm:items-center gap-1.5 sm:gap-4 py-1.5">
                  <Label className="text-sm font-semibold text-gray-800">ID</Label>
                  <span className="text-sm text-gray-800">{emp.email}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-[160px_1fr] sm:items-center gap-1.5 sm:gap-4 py-1.5">
                  <Label className="text-sm font-semibold text-gray-800 flex items-center gap-1.5">
                    {t("settings.editEmployee.account.password")}
                    <span title={t("settings.editEmployee.account.resetTooltip")}>
                      <HelpCircle className="h-4 w-4 text-gray-400" />
                    </span>
                  </Label>
                  <div>
                    <Button variant="outline" size="sm" onClick={() => setResetOpen(true)}>{t("settings.editEmployee.account.resetPassword")}</Button>
                  </div>
                </div>
              </div>
            ) : (
              <Row label={t("settings.addEmployee.sections.wabooks")}>
                <Button
                  variant="outline"
                  size="sm"
                  className="text-[#0069B9] border-blue-200 hover:bg-blue-50"
                  onClick={() => { setAddForm({ id: "", password: "", confirmPassword: "", idConfirmed: false }); setAddAccountOpen(true) }}
                >
                  <Plus className="h-3.5 w-3.5 mr-1" /> {t("settings.addEmployee.fields.addWabooks")}
                </Button>
              </Row>
            )}

            <div className="flex justify-end gap-3 pt-8">
              <Button variant="outline" onClick={() => router.push("/settings/employees")}>{t("settings.actions.cancel")}</Button>
              <Button className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white" onClick={handleUpdate}>{t("settings.actions.update")}</Button>
            </div>
          </div>
        </div>
      </div>

      {/* Add account dialog */}
      <Dialog open={addAccountOpen} onOpenChange={setAddAccountOpen}>
        <DialogContent className="sm:max-w-[560px]">
          <DialogHeader><DialogTitle>{t("settings.editEmployee.account.addTitle")}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-[140px_1fr_auto] items-center gap-3">
              <Label className="font-semibold">{t("settings.editEmployee.account.id")}</Label>
              <Input
                value={addForm.id}
                onChange={(e) => setAddForm(f => ({ ...f, id: e.target.value, idConfirmed: false }))}
                placeholder={t("settings.editEmployee.account.idPlaceholder")}
              />
              <Button
                variant="outline"
                onClick={() => {
                  const id = addForm.id.trim().toLowerCase()
                  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(id)) { toast.error(t("settings.editEmployee.account.invalidEmail")); return }
                  const usedByUser = users.some(u => u.idEmail.toLowerCase() === id)
                  const usedByEmployee = employees.some(e => e.id !== emp.id && e.subscribed && e.email.toLowerCase() === id)
                  if (usedByUser || usedByEmployee) { toast.error(t("settings.editEmployee.account.emailLinked")); setAddForm(f => ({ ...f, idConfirmed: false })); return }
                  setAddForm(f => ({ ...f, idConfirmed: true })); toast.success(t("settings.editEmployee.account.idAvailable"))
                }}
              >
                {t("settings.editEmployee.account.confirm")}
              </Button>
            </div>
            <div className="grid grid-cols-[140px_1fr_auto] items-center gap-3">
              <Label className="font-semibold flex items-center gap-1">
                {t("settings.editEmployee.account.password")}
                <span title={t("settings.editEmployee.account.passwordTooltip")}><HelpCircle className="h-3.5 w-3.5 text-gray-400" /></span>
              </Label>
              <Input type="password" value={addForm.password} onChange={(e) => setAddForm(f => ({ ...f, password: e.target.value }))} placeholder={t("settings.editEmployee.account.enterPassword")} />
              <span />
            </div>
            <div className="grid grid-cols-[140px_1fr_auto] items-center gap-3">
              <Label className="font-semibold">{t("settings.editEmployee.account.confirmPassword")}</Label>
              <Input type="password" value={addForm.confirmPassword} onChange={(e) => setAddForm(f => ({ ...f, confirmPassword: e.target.value }))} placeholder={t("settings.editEmployee.account.enterPassword")} />
              <span />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddAccountOpen(false)}>{t("settings.actions.cancel")}</Button>
            <Button
              className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white"
              onClick={() => {
                if (!addForm.id.trim() || !addForm.idConfirmed) { toast.error(t("settings.editEmployee.account.confirmId")); return }
                if (!addForm.password.trim()) { toast.error(t("settings.editEmployee.account.enterPassword")); return }
                if (addForm.password !== addForm.confirmPassword) { toast.error(t("settings.editEmployee.account.passwordsNoMatch")); return }
                updateEmployee(emp.id, { subscribed: true, email: addForm.id, password: addForm.password, passwordResetAt: new Date().toISOString() })
                setAddAccountOpen(false)
                toast.success(t("settings.editEmployee.account.created"))
              }}
            >
              {t("settings.actions.save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reset password dialog */}
      <Dialog open={resetOpen} onOpenChange={(o) => { setResetOpen(o); if (!o) { setPassword(""); setConfirmPassword(""); setShowPassword(false) } }}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader><DialogTitle>{t("settings.editEmployee.account.resetPassword")}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>{t("settings.editEmployee.account.id")}</Label>
              <p className="text-sm text-gray-800">{emp.email}</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-password">{t("settings.editEmployee.account.password")}</Label>
              <Input id="new-password" type={showPassword ? "text" : "password"} placeholder={t("settings.editEmployee.account.enterNewPassword")} value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm-password">{t("settings.editEmployee.account.confirmPassword")}</Label>
              <Input id="confirm-password" type={showPassword ? "text" : "password"} placeholder={t("settings.editEmployee.account.enterPassword")} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
            </div>
            <div className="flex items-center gap-2">
              <Checkbox id="show-password" checked={showPassword} onCheckedChange={(c) => setShowPassword(c === true)} />
              <Label htmlFor="show-password" className="text-sm font-normal cursor-pointer">{t("settings.editEmployee.account.showPassword")}</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setResetOpen(false)}>{t("settings.actions.cancel")}</Button>
            <Button className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white" onClick={handleResetPassword}>{t("settings.actions.save")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
