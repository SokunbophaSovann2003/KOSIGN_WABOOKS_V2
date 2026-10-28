"use client"

import { useEffect, useState } from "react"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import { Plus, Trash2 } from "lucide-react"
import type { PayrollEntry, PayrollEmployeeLine } from "@/types/payroll.types"
import { toast } from "sonner"
import { useAuthStore } from "@/stores/authStore"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (entry: PayrollEntry) => void
  editTarget?: PayrollEntry | null
  mode?: "create" | "edit"
}

const TYPES = ["Salary", "Salary & SIP(Seniority Indemnity Payment)", "Bonus"] as const

function todayDDMMYYYY(): string {
  const d = new Date()
  return `${String(d.getDate()).padStart(2, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${d.getFullYear()}`
}

function thisMonthMMYYYY(): string {
  const d = new Date()
  return `${String(d.getMonth() + 1).padStart(2, "0")}-${d.getFullYear()}`
}

function emptyEmployee(): PayrollEmployeeLine {
  return {
    id: `emp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: "",
    position: "",
    basicSalary: 0,
    positionAllowance: 0,
    otherAllowance: 0,
    advancedPayment: 0,
    withholdingTax: 0,
    otherDeduction: 0,
    earnings: 0,
    deductions: 0,
    netSalary: 0,
  }
}

function recompute(line: PayrollEmployeeLine): PayrollEmployeeLine {
  const earnings = (line.basicSalary || 0) + (line.positionAllowance || 0) + (line.otherAllowance || 0)
  const deductions = (line.advancedPayment || 0) + (line.withholdingTax || 0) + (line.otherDeduction || 0)
  return { ...line, earnings, deductions, netSalary: earnings - deductions }
}

export function NewPayrollEntryModal({ open, onOpenChange, onSave, editTarget, mode = "create" }: Props) {
  const currentUserName = useAuthStore((s) => s.user?.name)
  const [date, setDate] = useState(todayDDMMYYYY())
  const [monthYear, setMonthYear] = useState(thisMonthMMYYYY())
  const [type, setType] = useState<typeof TYPES[number]>("Salary")
  const [subject, setSubject] = useState("")
  const [currency, setCurrency] = useState<"USD" | "KHR">("USD")
  const [employees, setEmployees] = useState<PayrollEmployeeLine[]>([emptyEmployee()])

  useEffect(() => {
    if (!open) return
    if (editTarget && mode === "edit") {
      setDate(editTarget.date)
      setMonthYear(editTarget.monthYear)
      setType(editTarget.type)
      setSubject(editTarget.subject)
      setCurrency(editTarget.currency)
      setEmployees(editTarget.employees.length > 0 ? editTarget.employees : [emptyEmployee()])
    } else {
      setDate(todayDDMMYYYY())
      setMonthYear(thisMonthMMYYYY())
      setType("Salary")
      setSubject("")
      setCurrency("USD")
      setEmployees([emptyEmployee()])
    }
  }, [open, editTarget, mode])

  const totalEarnings = employees.reduce((s, e) => s + e.earnings, 0)
  const totalDeductions = employees.reduce((s, e) => s + e.deductions, 0)
  const netSalary = totalEarnings - totalDeductions

  function updateEmployee(idx: number, patch: Partial<PayrollEmployeeLine>) {
    setEmployees(prev => prev.map((e, i) => i === idx ? recompute({ ...e, ...patch }) : e))
  }

  function addEmployee() {
    setEmployees(prev => [...prev, emptyEmployee()])
  }

  function removeEmployee(idx: number) {
    setEmployees(prev => prev.length === 1 ? prev : prev.filter((_, i) => i !== idx))
  }

  function handleSave() {
    if (!subject.trim()) { toast.error("Subject is required"); return }
    if (employees.length === 0) { toast.error("At least one employee is required"); return }
    if (employees.some(e => !e.name.trim())) { toast.error("All employees need a name"); return }

    const entry: PayrollEntry = {
      id: editTarget?.id ?? `p-${Date.now()}`,
      date,
      monthYear,
      type,
      subject: subject.trim(),
      noOfEmployees: employees.length,
      currency,
      totalEarnings,
      totalDeductions,
      netSalary,
      remarks: editTarget?.remarks ?? "",
      status: editTarget?.status ?? "Not Yet Approved",
      approvalDocNo: editTarget?.approvalDocNo,
      employees,
      createdBy: editTarget?.createdBy ?? currentUserName ?? "—",
      createdAt: editTarget?.createdAt ?? todayDDMMYYYY(),
    }
    onSave(entry)
    onOpenChange(false)
    toast.success(mode === "edit" ? "Payroll entry updated" : "Payroll entry created")
  }

  const sym = currency === "USD" ? "$" : "R"
  const dec = currency === "USD" ? 2 : 0

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{mode === "edit" ? "Edit Payroll Entry" : "New Payroll Entry"}</DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-4 py-2">
          <div className="space-y-1.5">
            <Label htmlFor="payroll-date">Date</Label>
            <Input
              id="payroll-date"
              type="date"
              value={date && /^\d{2}-\d{2}-\d{4}$/.test(date) ? date.split("-").reverse().join("-") : ""}
              onChange={(e) => {
                if (!e.target.value) { setDate(""); return }
                const [y, m, d] = e.target.value.split("-")
                setDate(`${d}-${m}-${y}`)
              }}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="payroll-month">Month / Year</Label>
            <Input
              id="payroll-month"
              type="month"
              value={monthYear && /^\d{2}-\d{4}$/.test(monthYear) ? `${monthYear.slice(3)}-${monthYear.slice(0, 2)}` : ""}
              onChange={(e) => {
                if (!e.target.value) { setMonthYear(""); return }
                const [y, m] = e.target.value.split("-")
                setMonthYear(`${m}-${y}`)
              }}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="payroll-type">Type</Label>
            <Select value={type} onValueChange={(v) => setType(v as typeof TYPES[number])}>
              <SelectTrigger id="payroll-type"><SelectValue /></SelectTrigger>
              <SelectContent>
                {TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="payroll-currency">Currency</Label>
            <Select value={currency} onValueChange={(v) => setCurrency(v as "USD" | "KHR")}>
              <SelectTrigger id="payroll-currency"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="USD">USD</SelectItem>
                <SelectItem value="KHR">KHR</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5 col-span-2">
            <Label htmlFor="payroll-subject">Subject</Label>
            <Input id="payroll-subject" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="e.g. January 2026 Salary" />
          </div>
        </div>

        <div className="border-t pt-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-semibold text-gray-700">Employees ({employees.length})</h3>
            <Button variant="outline" size="sm" onClick={addEmployee}>
              <Plus className="h-4 w-4 mr-1" /> Add Employee
            </Button>
          </div>
          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-sm min-w-[160px]">Employee</TableHead>
                  <TableHead className="text-sm min-w-[120px]">Position</TableHead>
                  <TableHead className="text-sm text-right">Basic</TableHead>
                  <TableHead className="text-sm text-right">Position Allow.</TableHead>
                  <TableHead className="text-sm text-right">Other Allow.</TableHead>
                  <TableHead className="text-sm text-right">Adv. Payment</TableHead>
                  <TableHead className="text-sm text-right">WH Tax</TableHead>
                  <TableHead className="text-sm text-right">Other Ded.</TableHead>
                  <TableHead className="text-sm text-right">Net</TableHead>
                  <TableHead className="text-sm"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {employees.map((emp, idx) => (
                  <TableRow key={emp.id}>
                    <TableCell><Input value={emp.name} onChange={(e) => updateEmployee(idx, { name: e.target.value })} className="h-[30px]" placeholder="Name" /></TableCell>
                    <TableCell><Input value={emp.position ?? ""} onChange={(e) => updateEmployee(idx, { position: e.target.value })} className="h-[30px]" placeholder="Position" /></TableCell>
                    <TableCell><Input type="number" value={emp.basicSalary} onChange={(e) => updateEmployee(idx, { basicSalary: Number(e.target.value) })} className="h-[30px] w-24 text-right" step={dec === 2 ? "0.01" : "1"} /></TableCell>
                    <TableCell><Input type="number" value={emp.positionAllowance} onChange={(e) => updateEmployee(idx, { positionAllowance: Number(e.target.value) })} className="h-[30px] w-24 text-right" step={dec === 2 ? "0.01" : "1"} /></TableCell>
                    <TableCell><Input type="number" value={emp.otherAllowance} onChange={(e) => updateEmployee(idx, { otherAllowance: Number(e.target.value) })} className="h-[30px] w-24 text-right" step={dec === 2 ? "0.01" : "1"} /></TableCell>
                    <TableCell><Input type="number" value={emp.advancedPayment} onChange={(e) => updateEmployee(idx, { advancedPayment: Number(e.target.value) })} className="h-[30px] w-24 text-right" step={dec === 2 ? "0.01" : "1"} /></TableCell>
                    <TableCell><Input type="number" value={emp.withholdingTax} onChange={(e) => updateEmployee(idx, { withholdingTax: Number(e.target.value) })} className="h-[30px] w-24 text-right" step={dec === 2 ? "0.01" : "1"} /></TableCell>
                    <TableCell><Input type="number" value={emp.otherDeduction} onChange={(e) => updateEmployee(idx, { otherDeduction: Number(e.target.value) })} className="h-[30px] w-24 text-right" step={dec === 2 ? "0.01" : "1"} /></TableCell>
                    <TableCell className="text-sm text-right font-medium text-green-600">{sym}{emp.netSalary.toLocaleString(undefined, { minimumFractionDigits: dec })}</TableCell>
                    <TableCell>
                      <Button variant="ghost" size="icon" className="h-[30px] w-7 text-red-600" onClick={() => removeEmployee(idx)} disabled={employees.length === 1}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className="mt-3 flex justify-end gap-6 text-sm">
            <span>Total Earnings: <span className="font-medium">{sym}{totalEarnings.toLocaleString(undefined, { minimumFractionDigits: dec })}</span></span>
            <span className="text-red-600">Total Deductions: <span className="font-medium">{sym}{totalDeductions.toLocaleString(undefined, { minimumFractionDigits: dec })}</span></span>
            <span className="text-green-600">Net Salary: <span className="font-bold">{sym}{netSalary.toLocaleString(undefined, { minimumFractionDigits: dec })}</span></span>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button className="bg-[#0069B9] hover:bg-[#0057A0]" onClick={handleSave}>
            {mode === "edit" ? "Save Changes" : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
