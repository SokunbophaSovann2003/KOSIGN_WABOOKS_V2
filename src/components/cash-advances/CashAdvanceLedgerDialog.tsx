"use client"

import { useEffect, useMemo, useState } from "react"
import { ChevronDown } from "lucide-react"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList,
} from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import { useCashAdvancesStore } from "@/stores/cashAdvancesStore"
import { useUsersStore } from "@/stores/usersStore"
import { useEmployeesStore } from "@/stores/employeesStore"
import { toast } from "sonner"
import type { CashAdvanceLedger } from "@/types/cashAdvances.types"
import type { Currency } from "@/types/common"

const COLOR_PALETTE = [
  "#3B82F6", "#EC4899", "#10B981", "#F59E0B", "#8B5CF6", "#EF4444", "#14B8A6", "#6366F1",
]

const BANK_OPTIONS = ["ABA", "ACLEDA", "AMK", "AMRET", "CIMB", "FTBC", "PPCB", "SKB", "Wing", "Other"]

function splitAccountInfo(input: string): { bank: string; accountNo: string } {
  const trimmed = (input || "").trim()
  if (!trimmed) return { bank: "", accountNo: "" }
  const match = trimmed.match(/^([A-Za-z]+)\s+(.+)$/)
  if (match && BANK_OPTIONS.includes(match[1])) return { bank: match[1], accountNo: match[2] }
  return { bank: "", accountNo: trimmed }
}

function joinAccountInfo(bank: string, accountNo: string): string {
  const a = accountNo.trim()
  if (!bank && !a) return ""
  if (!bank) return a
  if (!a) return bank
  return `${bank} ${a}`
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  editing?: CashAdvanceLedger | null
}

interface FormState {
  ledgerName: string
  mainPersonInCharge: string
  currency: Currency
  bank: string
  accountNo: string
  status: "Active" | "Inactive"
}

const INITIAL: FormState = {
  ledgerName: "",
  mainPersonInCharge: "",
  currency: "USD",
  bank: "",
  accountNo: "",
  status: "Active",
}

function autoColor(seed: string): string {
  let hash = 0
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) | 0
  return COLOR_PALETTE[Math.abs(hash) % COLOR_PALETTE.length]
}

export function CashAdvanceLedgerDialog({ open, onOpenChange, editing }: Props) {
  const addLedger = useCashAdvancesStore((s) => s.addLedger)
  const updateLedger = useCashAdvancesStore((s) => s.updateLedger)
  const users = useUsersStore((s) => s.users)
  const employees = useEmployeesStore((s) => s.employees)
  const [form, setForm] = useState<FormState>(INITIAL)
  const [personOpen, setPersonOpen] = useState(false)

  const personOptions = useMemo(() => {
    const opts: { name: string; subtitle: string }[] = []
    const seen = new Set<string>()
    for (const e of employees) {
      if (!e.subscribed) continue
      const name = `${e.nameEn.given} ${e.nameEn.family}`.trim()
      const key = name.toLowerCase()
      if (!name || seen.has(key)) continue
      seen.add(key)
      opts.push({ name, subtitle: e.email })
    }
    for (const u of users) {
      const key = u.name.toLowerCase()
      if (!u.name || seen.has(key)) continue
      seen.add(key)
      opts.push({ name: u.name, subtitle: u.idEmail })
    }
    return opts.sort((a, b) => a.name.localeCompare(b.name))
  }, [users, employees])

  useEffect(() => {
    if (!open) return
    if (editing) {
      const { bank, accountNo } = splitAccountInfo(editing.bankAccount)
      setForm({
        ledgerName: editing.name,
        mainPersonInCharge: editing.assignees[0] ?? "",
        currency: editing.currency,
        bank,
        accountNo,
        status: editing.isActive ? "Active" : "Inactive",
      })
    } else {
      setForm(INITIAL)
    }
  }, [open, editing])

  const update = <K extends keyof FormState>(k: K, v: FormState[K]) =>
    setForm((f) => ({ ...f, [k]: v }))

  const handleSave = () => {
    const ledgerName = form.ledgerName.trim()
    const mainPerson = form.mainPersonInCharge.trim()
    if (!ledgerName) return toast.error("Advances Ledger Name is required")
    if (!mainPerson) return toast.error("Main Person in Charge is required")

    const assignees = editing
      ? [mainPerson, ...editing.assignees.slice(1)]
      : [mainPerson]
    const isActive = form.status === "Active"
    const bankAccount = joinAccountInfo(form.bank, form.accountNo)

    if (editing) {
      updateLedger(editing.id, {
        name: ledgerName,
        currency: form.currency,
        bankAccount,
        assignees,
        isActive,
      })
      toast.success("Ledger updated")
    } else {
      addLedger({
        name: ledgerName,
        currency: form.currency,
        bankAccount,
        assignees,
        colorBar: autoColor(ledgerName),
        isActive,
      })
      if (!isActive) {
        toast.info("New ledger marked as Inactive")
      }
      toast.success("Ledger created")
    }
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit Cash Advances" : "New Cash Advances"}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <FormRow label="Advances Ledger Name" required>
            <Input
              placeholder="e.g. CEO's Cash Advances"
              value={form.ledgerName}
              onChange={(e) => update("ledgerName", e.target.value)}
            />
          </FormRow>

          <FormRow label="Main Person in Charge" required>
            <Popover open={personOpen} onOpenChange={setPersonOpen}>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  role="combobox"
                  aria-expanded={personOpen}
                  className={cn(
                    "h-[30px] w-full justify-between font-normal",
                    !form.mainPersonInCharge && "text-muted-foreground"
                  )}
                >
                  <span className="truncate">
                    {form.mainPersonInCharge || "Search and select a user..."}
                  </span>
                  <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
                <Command>
                  <CommandInput placeholder="Search users..."  />
                  <CommandList>
                    <CommandEmpty>No users found.</CommandEmpty>
                    <CommandGroup>
                      {personOptions.map((p) => (
                        <CommandItem
                          key={p.name}
                          value={`${p.name} ${p.subtitle}`}
                          onSelect={() => {
                            update("mainPersonInCharge", p.name)
                            setPersonOpen(false)
                          }}
                          className="cursor-pointer"
                        >
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-medium truncate">{p.name}</div>
                            <div className="text-[11px] text-gray-500 truncate">{p.subtitle}</div>
                          </div>
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          </FormRow>

          <FormRow label="Currency" required>
            <Select value={form.currency} onValueChange={(v) => update("currency", v as Currency)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="USD">USD ($)</SelectItem>
                <SelectItem value="KHR">KHR (R)</SelectItem>
              </SelectContent>
            </Select>
          </FormRow>

          <FormRow label="Account Information">
            <div className="grid grid-cols-[160px_1fr] gap-3">
              <Select value={form.bank || undefined} onValueChange={(v) => update("bank", v)}>
                <SelectTrigger><SelectValue placeholder="Bank" /></SelectTrigger>
                <SelectContent>
                  {BANK_OPTIONS.map((b) => (
                    <SelectItem key={b} value={b}>{b}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                placeholder="Enter Account No."
                value={form.accountNo}
                onChange={(e) => update("accountNo", e.target.value)}
              />
            </div>
          </FormRow>

          <FormRow label="Status" required>
            <Select value={form.status} onValueChange={(v) => update("status", v as "Active" | "Inactive")}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="Active">Active</SelectItem>
                <SelectItem value="Inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </FormRow>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button className="bg-[#0069B9] hover:bg-[#0057A0]" onClick={handleSave}>
            {editing ? "Update" : "Create"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function FormRow({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[200px_1fr] items-start gap-3">
      <Label className="text-sm font-medium text-gray-700 pt-2">
        {label} {required && <span className="text-red-500">•</span>}
      </Label>
      <div>{children}</div>
    </div>
  )
}
