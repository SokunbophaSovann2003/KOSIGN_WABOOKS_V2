"use client"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"

import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select"
import { Plus, Trash2 } from "lucide-react"
import { COUNTRY_CODES } from "@/constants/countryCodes"

export interface EmployeeRow {
  name: string
  phone: { code: string; number: string }
  email: string
  remarks: string
  inChargeOfBilling: boolean
}

interface EmployeeInfoTableProps {
  employees: EmployeeRow[]
  onChange: (employees: EmployeeRow[]) => void
}

const emptyRow: EmployeeRow = {
  name: "",
  phone: { code: "+855", number: "" },
  email: "",
  remarks: "",
  inChargeOfBilling: false,
}

export function EmployeeInfoTable({ employees, onChange }: EmployeeInfoTableProps) {
  function updateRow(index: number, field: string, value: string | boolean) {
    const updated = [...employees]
    if (field === "phone.code") {
      updated[index] = { ...updated[index], phone: { ...updated[index].phone, code: value as string } }
    } else if (field === "phone.number") {
      updated[index] = { ...updated[index], phone: { ...updated[index].phone, number: value as string } }
    } else {
      updated[index] = { ...updated[index], [field]: value }
    }
    onChange(updated)
  }

  function addRow() {
    onChange([...employees, { ...emptyRow }])
  }

  function removeRow(index: number) {
    if (employees.length <= 1) return
    onChange(employees.filter((_, i) => i !== index))
  }

  return (
    <div>
      <div className="grid grid-cols-12 gap-2 mb-1">
        <div className="col-span-2"><span className="text-xs text-gray-500 font-semibold">Name</span></div>
        <div className="col-span-3"><span className="text-xs text-gray-500 font-semibold">Phone</span></div>
        <div className="col-span-3"><span className="text-xs text-gray-500 font-semibold">Email</span></div>
        <div className="col-span-2"><span className="text-xs text-gray-500 font-semibold">Remarks</span></div>
        <div className="col-span-1 text-center"><span className="text-xs text-gray-500 font-semibold">Billing</span></div>
      </div>
      <div className="space-y-2">
        {employees.map((emp, idx) => (
          <div key={idx} className="grid grid-cols-12 gap-2 items-center">
              <div className="col-span-2">
                <Input
                  value={emp.name}
                  onChange={(e) => updateRow(idx, "name", e.target.value)}
                  className="h-[30px]"
                  placeholder="Contact name"
                />
              </div>
              <div className="col-span-3">
                <div className="flex">
                  <Select
                    value={emp.phone.code}
                    onValueChange={(v) => updateRow(idx, "phone.code", v)}
                  >
                    <SelectTrigger className="w-20 px-2 rounded-r-none border-r-0">
                      <span className="text-sm">{emp.phone.code}</span>
                    </SelectTrigger>
                    <SelectContent>
                      {COUNTRY_CODES.map((c) => (
                        <SelectItem key={c.value} value={c.value} className="text-sm">
                          <span className="font-medium">{c.value}</span>
                          <span className="ml-3 text-gray-500">{c.country}</span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Input
                    value={emp.phone.number}
                    onChange={(e) => updateRow(idx, "phone.number", e.target.value)}
                    className="flex-1 rounded-l-none"
                    placeholder="Number"
                  />
                </div>
              </div>
              <div className="col-span-3">
                <Input
                  value={emp.email}
                  onChange={(e) => updateRow(idx, "email", e.target.value)}
                  className="h-[30px]"
                  placeholder="email@example.com"
                  type="email"
                />
              </div>
              <div className="col-span-2">
                <Input
                  value={emp.remarks}
                  onChange={(e) => updateRow(idx, "remarks", e.target.value)}
                  className="h-[30px]"
                  placeholder="Remarks"
                />
              </div>
              <div className="col-span-1 flex items-center justify-center">
                <Checkbox
                  id={`billing-${idx}`}
                  checked={emp.inChargeOfBilling}
                  onCheckedChange={(v) => updateRow(idx, "inChargeOfBilling", !!v)}
                />
              </div>
              <div className="col-span-1 flex items-center justify-center">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-[30px] w-7 text-red-400 hover:text-red-600"
                  onClick={() => removeRow(idx)}
                  disabled={employees.length <= 1}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
        ))}
      </div>
      <Button type="button" variant="outline" size="sm" onClick={addRow} className="mt-3">
        <Plus className="h-3.5 w-3.5 mr-1" /> Add
      </Button>
    </div>
  )
}
