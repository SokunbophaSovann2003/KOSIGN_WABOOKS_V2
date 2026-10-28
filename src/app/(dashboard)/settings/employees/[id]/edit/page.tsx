"use client"

import { useEffect, useMemo, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { ArrowLeft } from "lucide-react"
import { useEmployeesStore } from "@/stores/employeesStore"
import { toast } from "sonner"
import { useTranslation } from "@/hooks/useTranslation"

export default function EditEmployeePage() {
  const { t } = useTranslation()
  const params = useParams()
  const router = useRouter()
  const employees = useEmployeesStore((s) => s.employees)
  const updateEmployee = useEmployeesStore((s) => s.updateEmployee)
  const hydrated = useEmployeesStore((s) => s._hasHydrated)
  const emp = useMemo(() => employees.find(e => e.id === params.id), [employees, params.id])

  const [form, setForm] = useState<{
    familyNameKh: string; givenNameKh: string
    familyNameEn: string; givenNameEn: string
    legalIdType: string; legalIdNumber: string
    gender: "Male" | "Female"
    dateOfBirth: string; nationality: string
    position: string; department: string
    status: "Active" | "Inactive"
    mobileNo: string; officeNo: string
    email: string; entryDate: string
    address1: string; address2: string
    city: string; country: string
  } | null>(null)

  useEffect(() => {
    if (!emp) return
    setForm({
      familyNameKh: emp.nameKh.family,
      givenNameKh: emp.nameKh.given,
      familyNameEn: emp.nameEn.family,
      givenNameEn: emp.nameEn.given,
      legalIdType: emp.legalIdType,
      legalIdNumber: emp.legalIdNumber,
      gender: emp.gender,
      dateOfBirth: emp.dateOfBirth,
      nationality: emp.nationality,
      position: emp.position,
      department: emp.department,
      status: emp.status,
      mobileNo: emp.mobileNo,
      officeNo: emp.officeNo ?? "",
      email: emp.email,
      entryDate: emp.entryDate,
      address1: emp.address.line1,
      address2: emp.address.line2,
      city: emp.address.city,
      country: emp.address.country,
    })
  }, [emp])

  if (!hydrated) return <div className="text-center py-12 text-gray-400">Loading…</div>
  if (!emp) return <div className="text-center py-12 text-gray-500">{t("settings.editEmployee.notFound")}</div>
  if (!form) return <div className="text-center py-12 text-gray-500">Loading…</div>

  const update = <K extends keyof NonNullable<typeof form>>(key: K, value: NonNullable<typeof form>[K]) =>
    setForm(prev => prev ? { ...prev, [key]: value } : prev)

  const handleUpdate = () => {
    const errors: string[] = []
    if (!form.familyNameKh.trim() || !form.givenNameKh.trim()) errors.push(t("settings.addEmployee.fields.nameKh"))
    if (!form.familyNameEn.trim() || !form.givenNameEn.trim()) errors.push(t("settings.addEmployee.fields.nameEn"))
    if (!form.legalIdNumber.trim()) errors.push(t("settings.addEmployee.fields.legalId"))
    if (!form.mobileNo.trim()) errors.push(t("settings.addEmployee.fields.mobileNo"))
    if (!form.email.trim()) errors.push(t("settings.addEmployee.fields.email"))
    if (errors.length > 0) { toast.error(t("settings.addEmployee.toasts.required") + ": " + errors.join(", ")); return }
    updateEmployee(emp.id, {
      nameKh: { family: form.familyNameKh.trim(), given: form.givenNameKh.trim() },
      nameEn: { family: form.familyNameEn.trim(), given: form.givenNameEn.trim() },
      legalIdType: form.legalIdType,
      legalIdNumber: form.legalIdNumber.trim(),
      gender: form.gender,
      dateOfBirth: form.dateOfBirth,
      nationality: form.nationality,
      position: form.position.trim(),
      department: form.department.trim(),
      status: form.status,
      mobileNo: form.mobileNo.trim(),
      officeNo: form.officeNo.trim(),
      email: form.email.trim(),
      entryDate: form.entryDate,
      address: {
        line1: form.address1.trim(),
        line2: form.address2.trim(),
        city: form.city,
        country: form.country,
      },
    })
    toast.success(t("settings.editEmployee.toasts.updated"))
    router.push(`/settings/employees/${emp.id}`)
  }

  return (
    <div className="pb-24">
      <div className="mb-6">
        <Link href={`/settings/employees/${emp.id}`} className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-2">
          <ArrowLeft className="h-4 w-4" /> {t("settings.actions.back")}
        </Link>
        <h1 className="text-xl font-semibold text-gray-800">{t("settings.editEmployee.title")}</h1>
        <p className="text-sm text-gray-500">{form.givenNameEn} {form.familyNameEn}</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
        <div>
          <div className="bg-white rounded-lg border p-4 flex flex-col items-center">
            <Avatar className="h-48 w-48">
              {emp.photo && <AvatarImage src={emp.photo} alt={`${form.givenNameEn} ${form.familyNameEn}`} />}
              <AvatarFallback className="text-4xl bg-blue-50 text-blue-600">{form.givenNameEn[0]}{form.familyNameEn[0]}</AvatarFallback>
            </Avatar>
          </div>
        </div>

        <div className="xl:col-span-3 space-y-6">
          <Card>
            <CardHeader className="pb-3"><CardTitle className="text-sm">{t("settings.editEmployee.sections.personal")}</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>{t("settings.addEmployee.fields.nameKh")} *</Label>
                <div className="grid grid-cols-2 gap-3 mt-1">
                  <Input value={form.familyNameKh} onChange={e => update("familyNameKh", e.target.value)} className="font-khmer" />
                  <Input value={form.givenNameKh} onChange={e => update("givenNameKh", e.target.value)} className="font-khmer" />
                </div>
              </div>
              <div>
                <Label>{t("settings.addEmployee.fields.nameEn")} *</Label>
                <div className="grid grid-cols-2 gap-3 mt-1">
                  <Input value={form.familyNameEn} onChange={e => update("familyNameEn", e.target.value)} />
                  <Input value={form.givenNameEn} onChange={e => update("givenNameEn", e.target.value)} />
                </div>
              </div>
              <div><Label>{t("settings.addEmployee.fields.employeeNo")}</Label><Input defaultValue={emp.employeeNo} className="mt-1" disabled /></div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>{t("settings.addEmployee.fields.legalId")} *</Label>
                  <div className="flex gap-2 mt-1">
                    <Select value={form.legalIdType} onValueChange={v => update("legalIdType", v)}>
                      <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
                      <SelectContent><SelectItem value="National ID">{t("settings.addEmployee.fields.nationalId")}</SelectItem><SelectItem value="Passport">{t("settings.addEmployee.fields.passport")}</SelectItem></SelectContent>
                    </Select>
                    <Input value={form.legalIdNumber} onChange={e => update("legalIdNumber", e.target.value)} className="flex-1" />
                  </div>
                </div>
                <div>
                  <Label>{t("settings.addEmployee.fields.gender")} *</Label>
                  <RadioGroup value={form.gender} onValueChange={v => update("gender", v as typeof form.gender)} className="flex gap-4 mt-2.5">
                    <div className="flex items-center gap-2"><RadioGroupItem value="Male" id="m" /><Label htmlFor="m">{t("settings.addEmployee.fields.male")}</Label></div>
                    <div className="flex items-center gap-2"><RadioGroupItem value="Female" id="f" /><Label htmlFor="f">{t("settings.addEmployee.fields.female")}</Label></div>
                  </RadioGroup>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>{t("settings.addEmployee.fields.dateOfBirth")}</Label><Input value={form.dateOfBirth} onChange={e => update("dateOfBirth", e.target.value)} className="mt-1" /></div>
                <div>
                  <Label>{t("settings.addEmployee.fields.nationality")}</Label>
                  <Select value={form.nationality} onValueChange={v => update("nationality", v)}>
                    <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Cambodian">{t("settings.addEmployee.fields.cambodian")}</SelectItem>
                      <SelectItem value="Other">{t("settings.addEmployee.fields.other")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div><Label>{t("settings.addEmployee.fields.position")}</Label><Input value={form.position} onChange={e => update("position", e.target.value)} className="mt-1" /></div>
              <div><Label>{t("settings.editEmployee.fields.department")}</Label><Input value={form.department} onChange={e => update("department", e.target.value)} className="mt-1" /></div>
              <div>
                <Label>{t("settings.editEmployee.fields.status")}</Label>
                <RadioGroup value={form.status} onValueChange={v => update("status", v as typeof form.status)} className="flex gap-4 mt-1">
                  <div className="flex items-center gap-2"><RadioGroupItem value="Active" id="a" /><Label htmlFor="a">{t("settings.editEmployee.fields.active")}</Label></div>
                  <div className="flex items-center gap-2"><RadioGroupItem value="Inactive" id="i" /><Label htmlFor="i">{t("settings.editEmployee.fields.inactive")}</Label></div>
                </RadioGroup>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3"><CardTitle className="text-sm">{t("settings.editEmployee.sections.contact")}</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div><Label>{t("settings.addEmployee.fields.mobileNo")}</Label><Input value={form.mobileNo} onChange={e => update("mobileNo", e.target.value)} className="mt-1" /></div>
                <div><Label>{t("settings.addEmployee.fields.officeNo")}</Label><Input value={form.officeNo} onChange={e => update("officeNo", e.target.value)} className="mt-1" /></div>
              </div>
              <div><Label>{t("settings.addEmployee.fields.email")}</Label><Input value={form.email} onChange={e => update("email", e.target.value)} className="mt-1" /></div>
              <div><Label>{t("settings.addEmployee.fields.entryDate")}</Label><Input value={form.entryDate} onChange={e => update("entryDate", e.target.value)} className="mt-1" /></div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3"><CardTitle className="text-sm">{t("settings.editEmployee.sections.address")}</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div><Label>{t("settings.addEmployee.fields.address1")}</Label><Input value={form.address1} onChange={e => update("address1", e.target.value)} className="mt-1" /></div>
              <div><Label>{t("settings.addEmployee.fields.address2")}</Label><Input value={form.address2} onChange={e => update("address2", e.target.value)} className="mt-1" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>{t("settings.addEmployee.fields.city")}</Label><Input value={form.city} onChange={e => update("city", e.target.value)} className="mt-1" /></div>
                <div><Label>{t("settings.addEmployee.fields.country")}</Label><Input value={form.country} onChange={e => update("country", e.target.value)} className="mt-1" /></div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="fixed bottom-0 right-0 bg-white border-t border-gray-200 px-6 py-4 flex justify-end gap-3 z-50" style={{ width: "calc(100% - 200px)" }}>
        <Button variant="outline" onClick={() => router.push(`/settings/employees/${emp.id}`)}>{t("settings.actions.cancel")}</Button>
        <Button className="bg-[#0069B9] hover:bg-[#0057A0]" onClick={handleUpdate}>{t("settings.actions.update")}</Button>
      </div>
    </div>
  )
}
