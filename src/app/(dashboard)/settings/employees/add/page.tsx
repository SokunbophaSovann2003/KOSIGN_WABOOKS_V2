"use client"

import { useState, useRef } from "react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { ArrowLeft, HelpCircle, Plus, X } from "lucide-react"
import { toast } from "sonner"
import { useTranslation } from "@/hooks/useTranslation"
import { useEmployeesStore } from "@/stores/employeesStore"
import { useUsersStore } from "@/stores/usersStore"
import type { Employee } from "@/lib/mockData/employees.mock"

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
    // Personal email is only required when no WABOOKS account is being created.
    // When WABOOKS is set, the WABOOKS ID becomes the employee's email.
    if (!wabooksTouched && (!form.emailUser.trim() || !form.emailDomain.trim())) {
      errors.push(t("settings.addEmployee.fields.email"))
    }
    if (errors.length > 0) { toast.error(t("settings.addEmployee.toasts.required") + ": " + errors.join(", ")); return }

    if (wabooksTouched) {
      if (!form.wabooksId.trim() || !form.wabooksIdConfirmed) {
        toast.error("Please confirm the WABOOKS account ID.")
        return
      }
      if (!form.wabooksPassword) {
        toast.error("Please enter a WABOOKS account password.")
        return
      }
      if (form.wabooksPassword !== form.wabooksConfirmPassword) {
        toast.error("WABOOKS account passwords do not match.")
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
      dateOfBirth: form.dateOfBirth,
      nationality: form.nationality,
      position: form.position.trim(),
      department: "",
      officeNo: form.officeNo.trim() ? `${form.officeCode} ${form.officeNo.trim()}` : "",
      mobileNo: `${form.mobileCode} ${form.mobileNo.trim()}`,
      emergencyNo: form.emergencyNo.trim() ? `${form.emergencyCode} ${form.emergencyNo.trim()}` : "",
      email: accountEmail || (form.emailUser.trim() && form.emailDomain.trim() ? `${form.emailUser.trim()}@${form.emailDomain.trim()}` : ""),
      entryDate: form.entryDate,
      leaveDate: form.hasLeaveDate ? form.leaveDate : "",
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

  return (
    <div className="pb-24">
      <div className="mb-6">
        <Link href="/settings/employees" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-2">
          <ArrowLeft className="h-4 w-4" /> {t("settings.actions.back")}
        </Link>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-gray-800">{t("settings.addEmployee.title")}</h1>
            <p className="text-sm text-gray-500">{t("settings.addEmployee.required")}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
        {/* Photo */}
        <div>
          <div className="bg-white rounded-lg border p-4 flex flex-col items-center">
            <input ref={photoInputRef} type="file" accept="image/png,image/jpeg" className="hidden" onChange={handlePhoto} />
            <button
              type="button"
              onClick={() => photoInputRef.current?.click()}
              className="h-48 w-48 rounded-lg border-2 border-dashed border-gray-200 flex flex-col items-center justify-center bg-gray-50 cursor-pointer hover:border-blue-400 hover:bg-blue-50 overflow-hidden"
            >
              {photoUrl ? (
                <Image src={photoUrl} alt="Employee" width={192} height={192} className="object-cover h-full w-full" unoptimized />
              ) : (
                <>
                  <Plus className="h-8 w-8 text-gray-400 mb-1" />
                  <span className="text-sm text-gray-500">{t("settings.addEmployee.fields.photo")}</span>
                </>
              )}
            </button>
            <p className="text-xs text-gray-400 mt-2">{t("settings.addEmployee.fields.photoHint")}</p>
          </div>
        </div>

        {/* Form */}
        <div className="xl:col-span-3 space-y-6">
          <Card>
            <CardHeader className="pb-3"><CardTitle className="text-sm">{t("settings.addEmployee.sections.personal")}</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>{t("settings.addEmployee.fields.nameKh")} *</Label>
                <div className="grid grid-cols-2 gap-3 mt-1">
                  <Input placeholder={t("settings.addEmployee.fields.familyName")} value={form.familyNameKh} onChange={e => update("familyNameKh", e.target.value)} className="font-khmer" />
                  <Input placeholder={t("settings.addEmployee.fields.givenName")} value={form.givenNameKh} onChange={e => update("givenNameKh", e.target.value)} className="font-khmer" />
                </div>
              </div>
              <div>
                <Label>{t("settings.addEmployee.fields.nameEn")} *</Label>
                <div className="grid grid-cols-2 gap-3 mt-1">
                  <Input placeholder={t("settings.addEmployee.fields.familyName")} value={form.familyNameEn} onChange={e => update("familyNameEn", e.target.value)} />
                  <Input placeholder={t("settings.addEmployee.fields.givenName")} value={form.givenNameEn} onChange={e => update("givenNameEn", e.target.value)} />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <Label>{t("settings.addEmployee.fields.employeeNo")} *</Label>
                  <Input value={form.employeeNo} onChange={e => update("employeeNo", e.target.value)} className="mt-1" disabled={autoNo} />
                </div>
                <div className="flex items-end pb-1">
                  <div className="flex items-center gap-1.5">
                    <Checkbox id="autoNo" checked={autoNo} onCheckedChange={v => setAutoNo(!!v)} />
                    <Label htmlFor="autoNo" className="text-sm">{t("settings.addEmployee.fields.auto")}</Label>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>{t("settings.addEmployee.fields.legalId")} *</Label>
                  <div className="flex gap-2 mt-1">
                    <Select value={form.legalIdType} onValueChange={v => update("legalIdType", v)}>
                      <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
                      <SelectContent><SelectItem value="National ID">{t("settings.addEmployee.fields.nationalId")}</SelectItem><SelectItem value="Passport">{t("settings.addEmployee.fields.passport")}</SelectItem></SelectContent>
                    </Select>
                    <Input placeholder={t("settings.addEmployee.fields.idNumber")} className="flex-1" value={form.legalIdNumber} onChange={e => update("legalIdNumber", e.target.value)} />
                  </div>
                </div>
                <div>
                  <Label>{t("settings.addEmployee.fields.gender")} *</Label>
                  <RadioGroup value={form.gender} onValueChange={v => update("gender", v as "Male" | "Female")} className="flex gap-4 mt-2.5">
                    <div className="flex items-center gap-2"><RadioGroupItem value="Male" id="m" /><Label htmlFor="m">{t("settings.addEmployee.fields.male")}</Label></div>
                    <div className="flex items-center gap-2"><RadioGroupItem value="Female" id="f" /><Label htmlFor="f">{t("settings.addEmployee.fields.female")}</Label></div>
                  </RadioGroup>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>{t("settings.addEmployee.fields.dateOfBirth")} *</Label><Input type="date" className="mt-1" value={form.dateOfBirth} onChange={e => update("dateOfBirth", e.target.value)} /></div>
                <div>
                  <Label>{t("settings.addEmployee.fields.nationality")} *</Label>
                  <Select value={form.nationality} onValueChange={v => update("nationality", v)}>
                    <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Cambodian">{t("settings.addEmployee.fields.cambodian")}</SelectItem>
                      <SelectItem value="Thai">{t("settings.addEmployee.fields.thai")}</SelectItem>
                      <SelectItem value="Vietnamese">{t("settings.addEmployee.fields.vietnamese")}</SelectItem>
                      <SelectItem value="Other">{t("settings.addEmployee.fields.other")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label>{t("settings.addEmployee.fields.position")}</Label>
                <Input className="mt-1" placeholder={t("settings.addEmployee.fields.positionPlaceholder")} value={form.position} onChange={e => update("position", e.target.value)} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3"><CardTitle className="text-sm">{t("settings.addEmployee.sections.contact")}</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div><Label>{t("settings.addEmployee.fields.officeNo")}</Label><div className="flex gap-1 mt-1"><Input value={form.officeCode} onChange={e => update("officeCode", e.target.value)} className="w-16" /><Input placeholder={t("settings.addEmployee.fields.number")} className="flex-1" value={form.officeNo} onChange={e => update("officeNo", e.target.value)} /></div></div>
                <div><Label>{t("settings.addEmployee.fields.mobileNo")} *</Label><div className="flex gap-1 mt-1"><Input value={form.mobileCode} onChange={e => update("mobileCode", e.target.value)} className="w-16" /><Input placeholder={t("settings.addEmployee.fields.number")} className="flex-1" value={form.mobileNo} onChange={e => update("mobileNo", e.target.value)} /></div></div>
                <div><Label>{t("settings.addEmployee.fields.emergencyNo")}</Label><div className="flex gap-1 mt-1"><Input value={form.emergencyCode} onChange={e => update("emergencyCode", e.target.value)} className="w-16" /><Input placeholder={t("settings.addEmployee.fields.number")} className="flex-1" value={form.emergencyNo} onChange={e => update("emergencyNo", e.target.value)} /></div></div>
              </div>
              <div><Label>{t("settings.addEmployee.fields.email")} *</Label><div className="flex gap-1 mt-1"><Input placeholder={t("settings.addEmployee.fields.emailUserPlaceholder")} className="flex-1" value={form.emailUser} onChange={e => update("emailUser", e.target.value)} /><span className="flex items-center text-sm text-gray-400">@</span><Input placeholder={t("settings.addEmployee.fields.emailDomainPlaceholder")} className="flex-1" value={form.emailDomain} onChange={e => update("emailDomain", e.target.value)} /></div></div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>{t("settings.addEmployee.fields.entryDate")}</Label><Input type="date" className="mt-1" value={form.entryDate} onChange={e => update("entryDate", e.target.value)} /></div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Checkbox id="leaveDate" checked={form.hasLeaveDate} onCheckedChange={v => update("hasLeaveDate", !!v)} />
                    <Label htmlFor="leaveDate">{t("settings.addEmployee.fields.leaveDate")}</Label>
                  </div>
                  {form.hasLeaveDate && <Input type="date" value={form.leaveDate} onChange={e => update("leaveDate", e.target.value)} />}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3"><CardTitle className="text-sm">{t("settings.addEmployee.sections.address")}</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div><Label>{t("settings.addEmployee.fields.address1")}</Label><Input className="mt-1" placeholder={t("settings.addEmployee.fields.address1Placeholder")} value={form.address1} onChange={e => update("address1", e.target.value)} /></div>
              <div><Label>{t("settings.addEmployee.fields.address2")}</Label><Input className="mt-1" placeholder={t("settings.addEmployee.fields.address2Placeholder")} value={form.address2} onChange={e => update("address2", e.target.value)} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>{t("settings.addEmployee.fields.city")}</Label><Input className="mt-1" value={form.city} onChange={e => update("city", e.target.value)} /></div>
                <div><Label>{t("settings.addEmployee.fields.country")}</Label><Select value={form.country} onValueChange={v => update("country", v)}><SelectTrigger className="mt-1"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Cambodia">{t("settings.addEmployee.fields.cambodia")}</SelectItem><SelectItem value="Thailand">{t("settings.addEmployee.fields.thailand")}</SelectItem><SelectItem value="Vietnam">{t("settings.addEmployee.fields.vietnam")}</SelectItem></SelectContent></Select></div>
              </div>
            </CardContent>
          </Card>

          {showWabooks ? (
            <Card>
              <CardHeader className="pb-3 flex flex-row items-center justify-between space-y-0">
                <CardTitle className="text-sm">{t("settings.addEmployee.sections.wabooks")}</CardTitle>
                <button
                  type="button"
                  aria-label="Remove WABOOKS account"
                  className="text-gray-400 hover:text-gray-600"
                  onClick={() => {
                    setShowWabooks(false)
                    setForm(f => ({ ...f, wabooksId: "", wabooksPassword: "", wabooksConfirmPassword: "", wabooksIdConfirmed: false }))
                  }}
                >
                  <X className="h-4 w-4" />
                </button>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-[140px_1fr_auto] items-center gap-3">
                  <Label className="font-semibold">ID</Label>
                  <Input
                    value={form.wabooksId}
                    onChange={e => setForm(f => ({ ...f, wabooksId: e.target.value, wabooksIdConfirmed: false }))}
                    placeholder="Please enter with the Email format."
                  />
                  <Button
                    variant="outline"
                    onClick={() => {
                      const id = form.wabooksId.trim().toLowerCase()
                      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(id)) {
                        toast.error("Please enter a valid email format.")
                        return
                      }
                      const usedByUser = users.some(u => u.idEmail.toLowerCase() === id)
                      const usedByEmployee = employees.some(e => e.subscribed && e.email.toLowerCase() === id)
                      if (usedByUser || usedByEmployee) {
                        toast.error("This email is already linked to a WABOOKS account.")
                        update("wabooksIdConfirmed", false)
                        return
                      }
                      update("wabooksIdConfirmed", true)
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
                    value={form.wabooksPassword}
                    onChange={e => update("wabooksPassword", e.target.value)}
                    placeholder="Please enter a password."
                  />
                  <span />
                </div>
                <div className="grid grid-cols-[140px_1fr_auto] items-center gap-3">
                  <Label className="font-semibold">Confirm Password</Label>
                  <Input
                    type="password"
                    value={form.wabooksConfirmPassword}
                    onChange={e => update("wabooksConfirmPassword", e.target.value)}
                    placeholder="Please enter a password."
                  />
                  <span />
                </div>
              </CardContent>
            </Card>
          ) : (
            <button className="text-sm text-blue-600 hover:text-blue-700 flex items-center gap-1" onClick={() => setShowWabooks(true)}>
              <Plus className="h-3.5 w-3.5" /> {t("settings.addEmployee.fields.addWabooks")}
            </button>
          )}
        </div>
      </div>

      {/* Sticky Footer */}
      <div className="fixed bottom-0 right-0 bg-white border-t border-gray-200 px-6 py-4 flex justify-end gap-3 z-50" style={{ width: "calc(100% - 200px)" }}>
        <Button variant="outline" onClick={() => router.push("/settings/employees")}>{t("settings.actions.cancel")}</Button>
        <Button className="bg-[#0069B9] hover:bg-[#0057A0]" onClick={handleSave}>{t("settings.actions.save")}</Button>
      </div>
    </div>
  )
}
