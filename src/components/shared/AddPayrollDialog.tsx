"use client"

import { useEffect, useState } from "react"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { DatePicker } from "@/components/shared/DatePicker"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { SearchSelect, type SearchSelectOption } from "@/components/shared/SearchSelect"
import { Pencil } from "lucide-react"
import { cn } from "@/lib/utils"
import { CAMBODIA_BANKS } from "@/constants/cambodiaBanks"
import { NATIONALITIES } from "@/constants/nationalities"
import { useEmployeesStore } from "@/stores/employeesStore"
import type { Employee } from "@/lib/mockData/employees.mock"
import { useTranslation } from "@/hooks/useTranslation"
import { toast } from "@/lib/ui/app-toast"
import { COUNTRY_CODES } from "@/constants/countryCodes"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSaved?: () => void
  employee?: Employee | null
  /** Read-only "Payroll Details" view: fields disabled, footer shows Cancel / Edit. */
  readOnly?: boolean
  onEdit?: () => void
}

interface PayrollForm {
  familyNameKh: string
  givenNameKh: string
  familyNameEn: string
  givenNameEn: string
  employeeNo: string
  autoEmployeeNo: boolean
  legalIdType: string
  legalIdNumber: string
  gender: "Male" | "Female"
  dateOfBirth: string
  nationality: string
  department: string
  positionInternal: string
  entryDate: string
  status: "Active" | "Inactive"
  citizen: string
  employeeType: "Resident" | "Non-Resident"
  married: "Yes" | "No"
  dependentChild: string
  position: string
  accountBank: string
  accountNo: string
  mobileCode: string
  mobileNo: string
  emailUser: string
  emailDomain: string
}

const INITIAL: PayrollForm = {
  familyNameKh: "",
  givenNameKh: "",
  familyNameEn: "",
  givenNameEn: "",
  employeeNo: "",
  autoEmployeeNo: false,
  legalIdType: "National ID",
  legalIdNumber: "",
  gender: "Male",
  dateOfBirth: "",
  nationality: "Cambodian",
  department: "",
  positionInternal: "",
  entryDate: "",
  status: "Active",
  citizen: "Cambodian",
  employeeType: "Resident",
  married: "No",
  dependentChild: "0",
  position: "Others",
  accountBank: "",
  accountNo: "",
  mobileCode: "+855",
  mobileNo: "",
  emailUser: "",
  emailDomain: "",
}

// Inputs use ISO (YYYY-MM-DD); storage keeps DD-MM-YYYY to match existing mock data and table renders.
function toIso(d: string): string {
  if (!d) return ""
  if (/^\d{4}-\d{2}-\d{2}$/.test(d)) return d
  const m = d.match(/^(\d{2})-(\d{2})-(\d{4})$/)
  return m ? `${m[3]}-${m[2]}-${m[1]}` : ""
}
function fromIso(d: string): string {
  if (!d) return ""
  const m = d.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  return m ? `${m[3]}-${m[2]}-${m[1]}` : d
}

function fromEmployee(e: Employee): PayrollForm {
  const [emailUser = "", emailDomain = ""] = (e.email || "").split("@")
  const mobileMatch = (e.mobileNo || "").match(/^(\+\d+)\s*(.*)$/)
  return {
    familyNameKh: e.nameKh.family,
    givenNameKh: e.nameKh.given,
    familyNameEn: e.nameEn.family,
    givenNameEn: e.nameEn.given,
    employeeNo: e.employeeNo,
    autoEmployeeNo: false,
    legalIdType: e.legalIdType,
    legalIdNumber: e.legalIdNumber,
    gender: e.gender,
    dateOfBirth: toIso(e.dateOfBirth),
    nationality: e.nationality,
    department: e.department,
    positionInternal: e.position,
    entryDate: toIso(e.entryDate),
    status: e.status,
    citizen: e.eFiling?.citizen ?? e.nationality,
    employeeType: e.eFiling?.employeeType ?? "Resident",
    married: e.eFiling?.married ?? "No",
    dependentChild: String(e.eFiling?.dependentChild ?? 0),
    position: e.eFiling?.position ?? "Others",
    accountBank: e.bankName || "",
    accountNo: e.bankAccount || "",
    mobileCode: mobileMatch?.[1] || "+855",
    mobileNo: mobileMatch?.[2] || "",
    emailUser,
    emailDomain,
  }
}

export function AddPayrollDialog({ open, onOpenChange, onSaved, employee, readOnly = false, onEdit }: Props) {
  const { t } = useTranslation()
  const addEmployee = useEmployeesStore((s) => s.addEmployee)
  const updateEmployeeStore = useEmployeesStore((s) => s.updateEmployee)
  const employees = useEmployeesStore((s) => s.employees)
  const isEdit = !!employee
  const [form, setForm] = useState<PayrollForm>(INITIAL)
  const nationalityOptions: SearchSelectOption[] = NATIONALITIES.map((n) => ({ value: n, label: n }))
  const bankOptions: SearchSelectOption[] = CAMBODIA_BANKS.map((b) => ({
    value: b.shortName,
    label: b.shortName,
    subtitle: b.name,
    keywords: `${b.shortName} ${b.name} ${b.code}`,
  }))

  useEffect(() => {
    if (open) setForm(employee ? fromEmployee(employee) : INITIAL)
  }, [open, employee])

  const update = <K extends keyof PayrollForm>(k: K, v: PayrollForm[K]) =>
    setForm(f => ({ ...f, [k]: v }))

  const handleSave = () => {
    if (!form.familyNameKh || !form.givenNameKh) return toast.error(t("settings.payroll.form.errors.nameKh"))
    if (!form.familyNameEn || !form.givenNameEn) return toast.error(t("settings.payroll.form.errors.nameEn"))
    if (!form.autoEmployeeNo && !form.employeeNo) return toast.error(t("settings.payroll.form.errors.employeeNo"))
    if (!form.legalIdNumber) return toast.error(t("settings.payroll.form.errors.legalId"))
    if (!form.dateOfBirth) return toast.error(t("settings.payroll.form.errors.dateOfBirth"))
    if (!form.positionInternal) return toast.error(t("settings.payroll.form.errors.positionInternal"))
    if (!form.entryDate) return toast.error(t("settings.payroll.form.errors.entryDate"))
    if (!form.mobileNo.trim()) return toast.error(t("settings.payroll.form.errors.mobileNo"))
    if (!form.emailUser || !form.emailDomain) return toast.error(t("settings.payroll.form.errors.email"))

    const ts = Date.now()
    let employeeNo = form.employeeNo
    if (form.autoEmployeeNo) {
      const prefix = `${new Date().toISOString().slice(0, 10).replace(/-/g, "")}_`
      const taken = new Set(employees.map(e => e.employeeNo))
      let n = employees.filter(e => e.employeeNo.startsWith(prefix)).length + 1
      while (taken.has(`${prefix}${String(n).padStart(3, "0")}`)) n++
      employeeNo = `${prefix}${String(n).padStart(3, "0")}`
    } else if (!isEdit && employees.some(e => e.employeeNo === form.employeeNo)) {
      return toast.error(t("settings.payroll.form.errors.employeeNoExists").replace("{no}", form.employeeNo))
    }
    const patch = {
      nameKh: { family: form.familyNameKh.trim(), given: form.givenNameKh.trim() },
      nameEn: { family: form.familyNameEn.trim(), given: form.givenNameEn.trim() },
      employeeNo,
      legalIdType: form.legalIdType,
      legalIdNumber: form.legalIdNumber.trim(),
      gender: form.gender,
      dateOfBirth: fromIso(form.dateOfBirth),
      nationality: form.nationality,
      position: form.positionInternal.trim(),
      department: form.department.trim(),
      mobileNo: `${form.mobileCode} ${form.mobileNo.trim()}`,
      email: `${form.emailUser.trim()}@${form.emailDomain.trim()}`,
      entryDate: fromIso(form.entryDate),
      status: form.status,
      bankName: form.accountBank || undefined,
      bankAccount: form.accountNo.trim() || undefined,
      eFiling: {
        citizen: form.citizen,
        employeeType: form.employeeType,
        married: form.married,
        dependentChild: Number(form.dependentChild) || 0,
        position: form.position,
      },
    }

    if (isEdit && employee) {
      updateEmployeeStore(employee.id, patch)
      toast.success(t("settings.payroll.form.updatedSuccess"))
    } else {
      const newEmployee: Employee = {
        id: `e${ts}`,
        ...patch,
        officeNo: "",
        emergencyNo: "",
        leaveDate: "",
        address: { line1: "", line2: "", city: "Phnom Penh", country: "Cambodia" },
        subscribed: false,
      }
      addEmployee(newEmployee)
      toast.success(t("settings.payroll.form.addedSuccess"))
    }
    onSaved?.()
    onOpenChange(false)
  }

  const handleCancel = () => {
    onOpenChange(false)
  }

  const f = "settings.payroll.form" as const
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] !flex !flex-col !gap-0 !p-0 overflow-hidden">
        <DialogHeader className="shrink-0 px-6 pt-6 pb-3 border-b border-gray-200">
          <DialogTitle>{readOnly ? t("settings.payroll.modal.title") : isEdit ? t(`${f}.editTitle`) : t(`${f}.addTitle`)}</DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto min-w-0">
        <fieldset
          disabled={readOnly}
          className={cn(
            "px-6 py-4 space-y-8",
            // Dropdown triggers are <button>s, which globals.css forces to font-weight:700.
            // Their selected value is field content, not an action label — render it normal weight to match inputs.
            "[&_[role=combobox]]:font-normal! [&_[role=combobox]_span]:font-normal!",
            // Read-only "details" look: full opacity (no faded controls), a clearly muted gray fill,
            // borderless inputs/selects and softer text so it reads as a display panel, not an editable form.
            readOnly && [
              "[&_input:disabled]:opacity-100 [&_input:disabled]:cursor-default [&_input:disabled]:bg-gray-100 [&_input:disabled]:border-transparent [&_input:disabled]:text-gray-700 [&_input:disabled]:shadow-none",
              // text-gray-700! (important) so the bank Popover's outline button — which forces !text-primary (blue) — also reads as muted detail text, not a clickable link.
              "[&_button:disabled]:opacity-100 [&_button:disabled]:cursor-default [&_button:disabled]:bg-gray-100 [&_button:disabled]:border-transparent [&_button:disabled]:text-gray-700! [&_button:disabled]:shadow-none",
              "[&_[role=radio]]:opacity-100 [&_[role=checkbox]]:opacity-100",
            ]
          )}
        >
          <section>
            <h3 className="text-base font-semibold text-gray-800 mb-4">{t(`${f}.sectionEmployee`)}</h3>
            <div className="space-y-4">
              <FormRow label={t(`${f}.fullNameKh`)} required>
                <div className="grid grid-cols-2 gap-3">
                  <Input placeholder={t(`${f}.familyName`)} value={form.familyNameKh} onChange={e => update("familyNameKh", e.target.value)} className="font-khmer" />
                  <Input placeholder={t(`${f}.givenName`)} value={form.givenNameKh} onChange={e => update("givenNameKh", e.target.value)} className="font-khmer" />
                </div>
              </FormRow>

              <FormRow label={t(`${f}.fullNameEn`)} required>
                <div className="grid grid-cols-2 gap-3">
                  <Input placeholder={t(`${f}.familyName`)} value={form.familyNameEn} onChange={e => update("familyNameEn", e.target.value)} />
                  <Input placeholder={t(`${f}.givenName`)} value={form.givenNameEn} onChange={e => update("givenNameEn", e.target.value)} />
                </div>
              </FormRow>

              <FormRow label={t(`${f}.employeeNo`)} required>
                <div className="flex items-center gap-3">
                  <Input
                    placeholder={t(`${f}.employeeNoPlaceholder`)}
                    value={form.employeeNo}
                    onChange={e => update("employeeNo", e.target.value)}
                    disabled={form.autoEmployeeNo}
                    className="flex-1"
                  />
                  <label className="flex items-center gap-2 text-sm">
                    <Checkbox checked={form.autoEmployeeNo} onCheckedChange={c => update("autoEmployeeNo", c === true)} disabled={readOnly} />
                    {t(`${f}.auto`)}
                  </label>
                </div>
              </FormRow>

              <FormRow label={t(`${f}.legalId`)} required>
                <div className="grid grid-cols-[200px_1fr] gap-3">
                  <Select value={form.legalIdType} onValueChange={v => update("legalIdType", v)} disabled={readOnly}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="National ID">{t(`${f}.nationalId`)}</SelectItem>
                      <SelectItem value="Passport">{t(`${f}.passport`)}</SelectItem>
                    </SelectContent>
                  </Select>
                  <Input placeholder={t(form.legalIdType === "Passport" ? `${f}.legalIdPlaceholderPassport` : `${f}.legalIdPlaceholder`)} value={form.legalIdNumber} onChange={e => update("legalIdNumber", e.target.value)} />
                </div>
              </FormRow>

              <FormRow label={t(`${f}.gender`)} required>
                <RadioGroup value={form.gender} onValueChange={v => update("gender", v as "Male" | "Female")} disabled={readOnly} className="flex gap-6">
                  <label className="flex items-center gap-2 text-sm cursor-pointer">
                    <RadioGroupItem value="Male" /> {t(`${f}.male`)}
                  </label>
                  <label className="flex items-center gap-2 text-sm cursor-pointer">
                    <RadioGroupItem value="Female" /> {t(`${f}.female`)}
                  </label>
                </RadioGroup>
              </FormRow>

              <FormRow label={t(`${f}.dateOfBirth`)} required>
                <DatePicker value={form.dateOfBirth} onChange={(v) => update("dateOfBirth", v)} />
              </FormRow>

              <FormRow label={t(`${f}.nationality`)} required>
                <SearchSelect
                  value={form.nationality}
                  onChange={(v) => update("nationality", v)}
                  options={nationalityOptions}
                  placeholder={t(`${f}.selectNationality`)}
                  emptyText={t(`${f}.noNationality`)}
                  disabled={readOnly}
                />
              </FormRow>

              <FormRow label={t(`${f}.department`)}>
                <Input placeholder={t(`${f}.departmentPlaceholder`)} value={form.department} onChange={e => update("department", e.target.value)} />
              </FormRow>

              <FormRow label={t(`${f}.positionInternal`)} required>
                <Input placeholder={t(`${f}.positionInternalPlaceholder`)} value={form.positionInternal} onChange={e => update("positionInternal", e.target.value)} />
              </FormRow>

              <FormRow label={t(`${f}.entryDate`)} required>
                <DatePicker value={form.entryDate} onChange={(v) => update("entryDate", v)} />
              </FormRow>

              <FormRow label={t(`${f}.status`)} required>
                <RadioGroup value={form.status} onValueChange={v => update("status", v as "Active" | "Inactive")} disabled={readOnly} className="flex gap-6">
                  <label className="flex items-center gap-2 text-sm cursor-pointer">
                    <RadioGroupItem value="Active" /> {t(`${f}.active`)}
                  </label>
                  <label className="flex items-center gap-2 text-sm cursor-pointer">
                    <RadioGroupItem value="Inactive" /> {t(`${f}.inactive`)}
                  </label>
                </RadioGroup>
              </FormRow>
            </div>
          </section>

          <section className="border-t border-gray-200 pt-6">
            <h3 className="text-base font-semibold text-gray-800 mb-4">{t(`${f}.sectionEfiling`)}</h3>
            <div className="space-y-4">
              <FormRow label={t(`${f}.citizen`)} required>
                <SearchSelect
                  value={form.citizen}
                  onChange={(v) => update("citizen", v)}
                  options={nationalityOptions}
                  placeholder={t(`${f}.selectNationality`)}
                  emptyText={t(`${f}.noNationality`)}
                  disabled={readOnly}
                />
              </FormRow>

              <FormRow label={t(`${f}.employeeType`)} required>
                <RadioGroup value={form.employeeType} onValueChange={v => update("employeeType", v as "Resident" | "Non-Resident")} disabled={readOnly} className="flex gap-6">
                  <label className="flex items-center gap-2 text-sm cursor-pointer">
                    <RadioGroupItem value="Resident" /> {t(`${f}.resident`)}
                  </label>
                  <label className="flex items-center gap-2 text-sm cursor-pointer">
                    <RadioGroupItem value="Non-Resident" /> {t(`${f}.nonResident`)}
                  </label>
                </RadioGroup>
              </FormRow>

              <FormRow label={t(`${f}.married`)} required>
                <RadioGroup value={form.married} onValueChange={v => update("married", v as "Yes" | "No")} disabled={readOnly} className="flex gap-6">
                  <label className="flex items-center gap-2 text-sm cursor-pointer">
                    <RadioGroupItem value="Yes" /> {t(`${f}.yes`)}
                  </label>
                  <label className="flex items-center gap-2 text-sm cursor-pointer">
                    <RadioGroupItem value="No" /> {t(`${f}.no`)}
                  </label>
                </RadioGroup>
              </FormRow>

              <FormRow label={t(`${f}.dependentChild`)} required>
                <Input type="number" min="0" value={form.dependentChild} onChange={e => update("dependentChild", e.target.value)} />
              </FormRow>

              <FormRow label={t(`${f}.position`)} required>
                <Select value={form.position} onValueChange={v => update("position", v)} disabled={readOnly}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Others">{t(`${f}.positionOthers`)}</SelectItem>
                    <SelectItem value="Manager">{t(`${f}.positionManager`)}</SelectItem>
                    <SelectItem value="Director">{t(`${f}.positionDirector`)}</SelectItem>
                    <SelectItem value="Staff">{t(`${f}.positionStaff`)}</SelectItem>
                  </SelectContent>
                </Select>
              </FormRow>
            </div>
          </section>

          <section className="border-t border-gray-200 pt-6">
            <h3 className="text-base font-semibold text-gray-800 mb-4">{t(`${f}.sectionAccount`)}</h3>
            <div className="space-y-4">
              <FormRow label={t(`${f}.account`)}>
                <div className="grid grid-cols-2 gap-3">
                  <SearchSelect
                    value={form.accountBank}
                    onChange={(v) => update("accountBank", v)}
                    options={bankOptions}
                    placeholder={t(`${f}.selectBank`)}
                    emptyText={t(`${f}.noBank`)}
                    disabled={readOnly}
                  />
                  <Input placeholder={t(`${f}.accountNoPlaceholder`)} value={form.accountNo} onChange={e => update("accountNo", e.target.value)} />
                </div>
              </FormRow>

              <FormRow label={t(`${f}.mobileNo`)} required>
                <div className="grid grid-cols-[80px_1fr] gap-3">
                  <Select value={form.mobileCode} onValueChange={v => update("mobileCode", v)} disabled={readOnly}>
                    <SelectTrigger><span className="font-medium">{form.mobileCode}</span></SelectTrigger>
                    <SelectContent>
                      {COUNTRY_CODES.map((c) => (
                        <SelectItem key={c.value} value={c.value} className="text-sm">
                          <span className="font-medium">{c.value}</span>
                          <span className="ml-3 text-gray-500">{c.country}</span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Input placeholder={t(`${f}.mobileNoPlaceholder`)} value={form.mobileNo} onChange={e => update("mobileNo", e.target.value)} />
                </div>
              </FormRow>

              <FormRow label={t(`${f}.email`)} required>
                <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                  <Input placeholder={t(`${f}.emailPlaceholder`)} value={form.emailUser} onChange={e => update("emailUser", e.target.value)} />
                  <span className="text-gray-500">@</span>
                  <Input placeholder={t(`${f}.emailPlaceholder`)} value={form.emailDomain} onChange={e => update("emailDomain", e.target.value)} />
                </div>
              </FormRow>

              <div className="ml-[196px] text-xs text-gray-500 space-y-0.5">
                <p>{t(`${f}.noteEmail1`)}</p>
                <p>{t(`${f}.noteEmail2`)}</p>
              </div>
            </div>
          </section>
        </fieldset>
        </div>

        {readOnly ? (
          <DialogFooter className="shrink-0 px-6 py-4 border-t border-gray-200">
            <Button variant="outline" onClick={handleCancel}>{t("settings.actions.cancel")}</Button>
            <Button
              className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white"
              onClick={() => { onOpenChange(false); onEdit?.() }}
            >
              <Pencil className="h-4 w-4 mr-1" /> {t("settings.actions.edit")}
            </Button>
          </DialogFooter>
        ) : (
          <DialogFooter className="shrink-0 px-6 py-4 border-t border-gray-200">
            <Button variant="outline" onClick={handleCancel}>{t("settings.actions.cancel")}</Button>
            <Button className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white" onClick={handleSave}>{t("settings.actions.save")}</Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  )
}

function FormRow({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[180px_1fr] items-center gap-4">
      <Label className="text-sm font-medium text-gray-700">
        {label} {required && <span className="text-red-500">•</span>}
      </Label>
      <div>{children}</div>
    </div>
  )
}
