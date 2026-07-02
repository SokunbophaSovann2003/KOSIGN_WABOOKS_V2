"use client"

import { useEffect, useState } from "react"
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Plus, Minus } from "lucide-react"
import { useCashAdvancesStore } from "@/stores/cashAdvancesStore"
import { toast } from "@/lib/ui/app-toast"
import type { CashAdvanceLedger } from "@/types/cashAdvances.types"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  ledger: CashAdvanceLedger
}

export function UserManagementDialog({ open, onOpenChange, ledger }: Props) {
  const updateLedger = useCashAdvancesStore((s) => s.updateLedger)
  const [rows, setRows] = useState<string[]>([])

  useEffect(() => {
    if (!open) return
    setRows(ledger.assignees.length > 0 ? [...ledger.assignees] : [""])
  }, [open, ledger.assignees])

  const updateRow = (idx: number, value: string) =>
    setRows((r) => r.map((v, i) => (i === idx ? value : v)))

  const addRow = () => setRows((r) => [...r, ""])
  const removeRow = (idx: number) => setRows((r) => r.filter((_, i) => i !== idx))

  const handleSave = () => {
    const cleaned = rows.map((r) => r.trim()).filter((r) => r.length > 0)
    updateLedger(ledger.id, { assignees: cleaned })
    toast.success("Persons in charge updated")
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Cash Advances | User Management</DialogTitle>
        </DialogHeader>

        <div className="py-2">
          <div className="rounded-md border overflow-hidden">
            <div className="grid grid-cols-[1fr_70px] bg-gray-50 px-3 py-2 text-xs font-medium text-gray-600">
              <div>Name</div>
              <div className="text-right">Action</div>
            </div>
            <div className="divide-y">
              {rows.map((value, idx) => (
                <div key={idx} className="grid grid-cols-[1fr_70px] items-center gap-3 px-3 py-2">
                  <Input
                    placeholder="Person in charge"
                    value={value}
                    onChange={(e) => updateRow(idx, e.target.value)}
                    
                  />
                  <div className="flex items-center justify-end gap-1">
                    <button
                      type="button"
                      onClick={addRow}
                      className="inline-flex items-center justify-center h-[30px] w-7 rounded-full bg-blue-500 hover:bg-blue-600 text-white"
                      aria-label="Add person"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeRow(idx)}
                      disabled={rows.length === 1}
                      className="inline-flex items-center justify-center h-[30px] w-7 rounded-full bg-red-500 hover:bg-red-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-white"
                      aria-label="Remove person"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button className="bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white" onClick={handleSave}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
