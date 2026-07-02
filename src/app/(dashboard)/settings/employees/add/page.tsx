"use client"

import { useState, useRef } from "react"
import Image from "next/image"
import { useRouter } from "next/navigation"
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
import { ArrowLeft, HelpCircle, Plus, Trash2, X } from "lucide-react"
import { toast } from "@/lib/ui/app-toast"
import { useTranslation } from "@/hooks/useTranslation"
import { useEmployeesStore } from "@/stores/employeesStore"
import { useUsersStore } from "@/stores/usersStore"
import type { Employee } from "@/lib/mockData/employees.mock"
import { Row, PhoneCodeSelect, isoToDMY } from "@/components/settings/employee-form-parts"
import { StatusDialog, type StatusKind } from "@/components/shared/StatusDialog"

interface EmployeeForm {
  familyNameKh: string
  givenNameKh: string
  familyNameEn: string
  givenNameEn: string
  employeeNo: string
  legalIdType: string
  legalIdNumber: string
  gender: "Male" | "Female"
  dateOfBirth: string
  nationality: string
  position: string
  officeCode: string
  officeNo: string
  mobileCode: string
  mobileNo: string
  emergencyCode: string
  emergencyNo: string
  emailUser: string
  emailDomain: string
  entryDate: string
  leaveDate: string
  hasLeaveDate: boolean
  address1: string
  address2: string
  city: string
  country: string
  wabooksId: string
  wabooksPassword: string
  wabooksConfirmPassword: string
  wabooksIdConfirmed: boolean
}

const INITIAL: EmployeeForm = {
  familyNameKh: "", givenNameKh: "",
  familyNameEn: "", givenNameEn: "",
  employeeNo: "20260408_001",
  legalIdType: "National ID", legalIdNumber: "",
  gender: "Male",
  dateOfBirth: "",
  nationality: "Cambodian",
  position: "",
  officeCode: "+855", officeNo: "",
  mobileCode: "+855", mobileNo: "",
  emergencyCode: "+855", emergencyNo: "",
  emailUser: "", emailDomain: "",
  entryDate: "", leaveDate: "", hasLeaveDate: false,
  address1: "", address2: "", city: "Phnom Penh", country: "Cambodia",
  wabooksId: "", wabooksPassword: "", wabooksConfirmPassword: "", wabooksIdConfirmed: false,
}

export default function AddEmployeePage() {
  const { t } = useTranslation()
  const router = useRouter()
  const addEmployee = useEmployeesStore((s) => s.addEmployee)
  const employees = useEmployeesStore((s) => s.employees)
  const users = useUsersStore((s) => s.users)
  const [autoNo, setAutoNo] = useState(true)
  const [form, setForm] = useState<EmployeeForm>(INITIAL)
  const [photoUrl, setPhotoUrl] = useState<string | null>(null)
  const [showWabooks, setShowWabooks] = useState(false)
  const [idDialog, setIdDialog] = useState<{ open: boolean; kind: StatusKind; title: string; lines: string[] }>({ open: false, kind: "info", title: "", lines: [] })
  const photoInputRef = useRef<HTMLInputElement>(null)

  const update = <K extends keyof EmployeeForm>(key: K, value: EmployeeForm[K]) =>
    setForm(prev => ({ ...prev, [key]: value }))

  const handlePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 2 * 1024 * 1024) { toast.error(t("settings.addEmployee.toasts.fileTooLarge")); return }
    if (!["image/png", "image/jpeg"].includes(file.type)) { toast.error(t("settings.addEmployee.toasts.onlyPngJpg")); return }
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === "string") setPhotoUrl(reader.result)
    }
    reader.readAsDataURL(file)
  }

  const handleSave = () => {
    const wabooksTouched = showWabooks && (
      form.wabooksId.trim().length > 0 ||
      form.wabooksPassword.length > 0 ||
      form.wabooksConfirmPassword.length > 0
    )

    // Minimum validation
    const errors: string[] = []
    if (!form.familyNameKh.trim() || !form.givenNameKh.trim()) errors.push(t("settings.addEmployee.fields.nameKh"))
    if (!form.familyNameEn.trim() || !form.givenNameEn.trim()) errors.push(t("settings.addEmployee.fields.nameEn"))
    if (!form.legalIdNumber.trim()) errors.push(t("settings.addEmployee.fields.legalId"))
    if (!form.dateOfBirth) errors.push(t("settings.addEmployee.fields.dateOfBirth"))
    if (!form.mobileNo.trim()) errors.push(t("settings.addEmployee.fields.mobileNo"))
    // Personal email is only required when no WeBOOKS account is being created.
    // When WeBOOKS is set, the WeBOOKS ID becomes the employee's email.
    if (!wabooksTouched && (!form.emailUser.trim() || !form.emailDomain.trim())) {
      errors.push(t("settings.addEmployee.fields.email"))
    }
    if (errors.length > 0) { toast.error(t("settings.addEmployee.toasts.required") + ": " + errors.join(", ")); return }

    if (wabooksTouched) {
      if (!form.wabooksId.trim() || !form.wabooksIdConfirmed) {
        toast.error(t("settings.addEmployee.wabooks.confirmIdFirst"))
        return
      }
      const id = form.wabooksId.trim().toLowerCase()
      const idTaken =
        users.some(u => u.idEmail.toLowerCase() === id) ||
        employees.some(e => e.subscribed && e.email.toLowerCase() === id)
      if (idTaken) {
        toast.error(t("settings.addEmployee.wabooks.idUsedByAnother"))
        return
      }
      if (!form.wabooksPassword) {
        toast.error(t("settings.addEmployee.wabooks.enterPassword"))
        return
      }
      if (form.wabooksPassword !== form.wabooksConfirmPassword) {
        toast.error(t("settings.addEmployee.wabooks.passwordsNoMatch"))
        return
      }
    }
    const accountEmail = wabooksTouched ? form.wabooksId.trim() : ""
    const newEmployee: Employee = {
      id: `e${Date.now()}`,
      nameKh: { family: form.familyNameKh.trim(), given: form.givenNameKh.trim() },
      nameEn: { family: form.familyNameEn.trim(), given: form.givenNameEn.trim() },
      employeeNo: form.employeeNo,
      legalIdType: form.legalIdType,
      legalIdNumber: form.legalIdNumber.trim(),
      gender: form.gender,
      dateOfBirth: isoToDMY(form.dateOfBirth),
      nationality: form.nationality,
      position: form.position.trim(),
      department: "",
      officeNo: form.officeNo.trim() ? `${form.officeCode} ${form.officeNo.trim()}` : "",
      mobileNo: `${form.mobileCode} ${form.mobileNo.trim()}`,
      emergencyNo: form.emergencyNo.trim() ? `${form.emergencyCode} ${form.emergencyNo.trim()}` : "",
      email: accountEmail || (form.emailUser.trim() && form.emailDomain.trim() ? `${form.emailUser.trim()}@${form.emailDomain.trim()}` : ""),
      entryDate: isoToDMY(form.entryDate),
      leaveDate: form.hasLeaveDate ? isoToDMY(form.leaveDate) : "",
      address: {
        line1: form.address1.trim(),
        line2: form.address2.trim(),
        city: form.city,
        country: form.country,
      },
      status: "Active",
      subscribed: wabooksTouched,
      photo: photoUrl ?? undefined,
      password: wabooksTouched ? form.wabooksPassword : undefined,
      passwordResetAt: wabooksTouched ? new Date().toISOString() : undefined,
    }
    addEmployee(newEmployee)
    toast.success(t("settings.addEmployee.toasts.saved"))
    router.push("/settings/employees")
  }

  const initials = `${form.givenNameEn[0] ?? ""}${form.familyNameEn[0] ?? ""}`.toUpperCase()

  // WeBOOKS account ID (email) must be unique — one ID per employee account.
  const wabooksId = form.wabooksId.trim().toLowerCase()
  const wabooksIdValidFormat = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(wabooksId)
  const wabooksIdTaken = wabooksId.length > 0 && (
    users.some(u => u.idEmail.toLowerCase() === wabooksId) ||
    employees.some(e => e.subscribed && e.email.toLowerCase() === wabooksId)
  )

  return (
    <div className="pb-8">
      <div className="mb-6 pb-4 border-b border-gray-200 flex items-start justify-between">
        <div>
          <Link href="/settings/employees" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-2">
            <ArrowLeft className="h-4 w-4" /> {t("settings.actions.back")}
          </Link>
          <h1 className="text-xl font-semibold text-gray-800">{t("settings.addEmployee.title")}</h1>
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
                  aria-label={t("settings.addEmployee.changePhoto")}
                >
                  <Image src={photoUrl} alt={initials} width={150} height={178} className="object-cover h-full w-full" unoptimized />
                </button>
                <button
                  type="button"
                  onClick={() => { setPhotoUrl(null); if (photoInputRef.current) photoInputRef.current.value = "" }}
                  aria-label={t("settings.addEmployee.removePhoto")}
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
            <div className="border-t border-gray-200 mt-5 mb-3" />
            {showWabooks ? (
              <div className="mt-1">
                <div className="flex items-center justify-between py-1.5">
                  <p className="text-sm font-semibold text-gray-800">{t("settings.addEmployee.sections.wabooks")}</p>
                  <button
                    type="button"
                    aria-label={t("settings.addEmployee.wabooks.removeAccount")}
                    className="text-gray-400 hover:text-gray-600"
                    onClick={() => {
                      setShowWabooks(false)
                      setForm(f => ({ ...f, wabooksId: "", wabooksPassword: "", wabooksConfirmPassword: "", wabooksIdConfirmed: false }))
                    }}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <Row label={t("settings.addEmployee.wabooks.id")} required>
                  <div className="flex gap-2">
                    <Input
                      className="flex-1"
                      value={form.wabooksId}
                      onChange={e => setForm(f => ({ ...f, wabooksId: e.target.value, wabooksIdConfirmed: false }))}
                      placeholder={t("settings.addEmployee.wabooks.idPlaceholder")}
                    />
                    <Button
                      variant="outline"
                      className="shrink-0"
                      onClick={() => {
                        if (!wabooksIdValidFormat) {
                          update("wabooksIdConfirmed", false)
                          setIdDialog({ open: true, kind: "error", title: t("settings.addEmployee.wabooks.dialogError"), lines: [t("settings.addEmployee.wabooks.idPlaceholder")] })
                          return
                        }
                        if (wabooksIdTaken) {
                          update("wabooksIdConfirmed", false)
                          setIdDialog({ open: true, kind: "error", title: t("settings.addEmployee.wabooks.dialogError"), lines: [t("settings.addEmployee.wabooks.idInUse"), t("settings.addEmployee.wabooks.idErrorCode"), t("settings.addEmployee.wabooks.checkId")] })
                          return
                        }
                        update("wabooksIdConfirmed", true)
                        setIdDialog({ open: true, kind: "info", title: t("settings.addEmployee.wabooks.dialogInfo"), lines: [t("settings.addEmployee.wabooks.idValid")] })
                      }}
                    >
                      {t("settings.actions.confirm")}
                    </Button>
                  </div>
                </Row>
                <Row label={t("settings.addEmployee.wabooks.password")} required>
                  <div className="flex items-center gap-2">
                    <Input
                      type="password"
                      className="flex-1"
                      value={form.wabooksPassword}
                      onChange={e => update("wabooksPassword", e.target.value)}
                      placeholder={t("settings.addEmployee.wabooks.passwordPlaceholder")}
                    />
                    <span title={t("settings.addEmployee.wabooks.passwordHint")}><HelpCircle className="h-4 w-4 text-gray-400" /></span>
                  </div>
                </Row>
                <Row label={t("settings.addEmployee.wabooks.confirmPassword")} required>
                  <Input
                    type="password"
                    value={form.wabooksConfirmPassword}
                    onChange={e => update("wabooksConfirmPassword", e.target.value)}
                    placeholder={t("settings.addEmployee.wabooks.passwordPlaceholder")}
                  />
                </Row>
              </div>
            ) : (
              <Row label={t("settings.addEmployee.sections.wabooks")}>
                <Button
                  variant="outline"
                  size="sm"
                  className="text-[#0069B9] border-blue-200 hover:bg-blue-50"
                  onClick={() => setShowWabooks(true)}
                >
                  <Plus className="h-3.5 w-3.5 mr-1" /> {t("settings.addEmployee.fields.addWabooks")}
                </Button>
              </Row>
            )}

            <div className="flex justify-end gap-3 pt-8">
              <Button variant="outline" onClick={() => router.push("/settings/employees")}>{t("settings.actions.cancel")}</Button>
              <Button className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white" onClick={handleSave}>{t("settings.actions.save")}</Button>
            </div>
          </div>
        </div>
      </div>

      <StatusDialog
        open={idDialog.open}
        onOpenChange={(o) => setIdDialog(d => ({ ...d, open: o }))}
        kind={idDialog.kind}
        title={idDialog.title}
        lines={idDialog.lines}
      />
    </div>
  )
}
