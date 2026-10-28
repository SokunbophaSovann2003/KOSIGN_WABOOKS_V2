"use client"

import { useMemo, useState } from "react"
import { PageHeader } from "@/components/layout/PageHeader"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Checkbox } from "@/components/ui/checkbox"
import { Switch } from "@/components/ui/switch"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import { ArrowUp, ArrowDown, ChevronsUpDown, Check } from "lucide-react"
import { cn } from "@/lib/utils"
import { mockUsers } from "@/lib/mockData/users.mock"
import { mockUSDAccounts, mockKHRAccounts, type BankAccount } from "@/lib/mockData/bankAccounts.mock"
import { mockTimeDeposits } from "@/lib/mockData/timeDeposits.mock"
import { mockLoans } from "@/lib/mockData/loans.mock"
import { toast } from "sonner"

interface AccountRow {
  id: string
  accountType: string
  bank: string
  accountNo: string
  currency: "USD" | "KHR"
  type: "Manual" | "Online"
}

type SortKey = keyof Pick<AccountRow, "accountType" | "bank" | "accountNo" | "currency" | "type">

function buildAccountRows(): AccountRow[] {
  const fromBank = (a: BankAccount): AccountRow => ({
    id: a.id,
    accountType: a.accountType,
    bank: a.bank,
    accountNo: a.accountNo,
    currency: a.currency,
    type: a.inputType === "manual" ? "Manual" : "Online",
  })
  return [
    ...mockUSDAccounts.map(fromBank),
    ...mockKHRAccounts.map(fromBank),
    ...mockTimeDeposits.map((t) => ({
      id: `td-${t.id}`,
      accountType: "Time Deposits",
      bank: t.bank,
      accountNo: t.accountNo,
      currency: t.currency,
      type: "Manual" as const,
    })),
    ...mockLoans.map((l) => ({
      id: `ln-${l.id}`,
      accountType: "Loan",
      bank: l.bank,
      accountNo: l.accountNo,
      currency: l.currency,
      type: "Manual" as const,
    })),
  ]
}

// Permissions stored per-employee in localStorage: { [employeeId]: { [accountId]: boolean } }
const STORAGE_KEY = "wabooks-account-permissions"

function loadPermissions(): Record<string, Record<string, boolean>> {
  if (typeof window === "undefined") return {}
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}")
  } catch {
    return {}
  }
}
function savePermissions(map: Record<string, Record<string, boolean>>) {
  if (typeof window === "undefined") return
  localStorage.setItem(STORAGE_KEY, JSON.stringify(map))
}

const ALL_USERS = "__ALL__"

export default function AccountPermissionPage() {
  const employees = useMemo(() => mockUsers.filter((u) => u.status === "Active"), [])
  const [selectedEmpId, setSelectedEmpId] = useState<string>(employees[0]?.id ?? "")
  const [permsByEmp, setPermsByEmp] = useState<Record<string, Record<string, boolean>>>(() => loadPermissions())

  const [userOpen, setUserOpen] = useState(false)
  const [sortKey, setSortKey] = useState<SortKey>("accountType")
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc")

  const isAllUsers = selectedEmpId === ALL_USERS

  const rows = useMemo(() => {
    const list = buildAccountRows()
    list.sort((a, b) => {
      const av = a[sortKey] || ""
      const bv = b[sortKey] || ""
      if (av < bv) return sortDir === "asc" ? -1 : 1
      if (av > bv) return sortDir === "asc" ? 1 : -1
      return 0
    })
    return list
  }, [sortKey, sortDir])

  // When "All Users" selected: ON only if every employee has that account enabled
  const empPerms: Record<string, boolean> = isAllUsers
    ? Object.fromEntries(rows.map((r) => [
        r.id,
        employees.length > 0 && employees.every((e) => permsByEmp[e.id]?.[r.id]),
      ]))
    : permsByEmp[selectedEmpId] || {}

  const allOn = rows.length > 0 && rows.every((r) => empPerms[r.id])

  function setPerm(accountId: string, value: boolean) {
    if (isAllUsers) {
      // Apply to all employees
      const next = { ...permsByEmp }
      employees.forEach((e) => {
        next[e.id] = { ...(next[e.id] || {}), [accountId]: value }
      })
      setPermsByEmp(next)
      savePermissions(next)
    } else {
      const next = {
        ...permsByEmp,
        [selectedEmpId]: { ...(permsByEmp[selectedEmpId] || {}), [accountId]: value },
      }
      setPermsByEmp(next)
      savePermissions(next)
    }
  }

  function toggleAll() {
    const target = !allOn
    const empMap: Record<string, boolean> = {}
    rows.forEach((r) => { empMap[r.id] = target })
    if (isAllUsers) {
      const next = { ...permsByEmp }
      employees.forEach((e) => { next[e.id] = { ...empMap } })
      setPermsByEmp(next)
      savePermissions(next)
    } else {
      const next = { ...permsByEmp, [selectedEmpId]: empMap }
      setPermsByEmp(next)
      savePermissions(next)
    }
    toast.success(target ? "All accounts enabled" : "All accounts disabled")
  }

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortDir(sortDir === "asc" ? "desc" : "asc")
    else { setSortKey(key); setSortDir("asc") }
  }
  function SortIcon({ k }: { k: SortKey }) {
    if (sortKey !== k) return <ChevronsUpDown className="inline h-3 w-3 ml-1 text-gray-400" />
    return sortDir === "asc"
      ? <ArrowUp className="inline h-3 w-3 ml-1" />
      : <ArrowDown className="inline h-3 w-3 ml-1" />
  }

  return (
    <div>
      <PageHeader title="Account Permission" />

      <div className="flex items-center justify-between mb-3">
        <Popover open={userOpen} onOpenChange={setUserOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              className="flex h-[30px] w-72 items-center justify-between rounded-[5px] border border-[#ECEFF1] bg-background pl-[10px] pr-[8px] text-[14px] ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
            >
              <span className="truncate">
                {selectedEmpId === ALL_USERS
                  ? "All Users"
                  : (employees.find((e) => e.id === selectedEmpId)?.name ?? "Select")}
              </span>
              <ChevronsUpDown className="h-4 w-4 text-gray-400 shrink-0 ml-2" />
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-72 p-0" align="start">
            <Command>
              <CommandInput placeholder="Search user..." />
              <CommandList>
                <CommandEmpty>No user found.</CommandEmpty>
                <CommandGroup>
                  <CommandItem
                    value="All Users"
                    onSelect={() => { setSelectedEmpId(ALL_USERS); setUserOpen(false) }}
                  >
                    <Check className={cn("mr-2 h-4 w-4", selectedEmpId === ALL_USERS ? "opacity-100" : "opacity-0")} />
                    All Users
                  </CommandItem>
                  {employees.map((u) => (
                    <CommandItem
                      key={u.id}
                      value={`${u.name} ${u.role}`}
                      onSelect={() => { setSelectedEmpId(u.id); setUserOpen(false) }}
                    >
                      <Check className={cn("mr-2 h-4 w-4", selectedEmpId === u.id ? "opacity-100" : "opacity-0")} />
                      {u.name} ({u.role})
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <Checkbox checked={allOn} onCheckedChange={toggleAll} />
          <span>Select All</span>
        </label>
      </div>

      <div className="bg-white rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="cursor-pointer select-none" onClick={() => toggleSort("accountType")}>Account Type<SortIcon k="accountType" /></TableHead>
              <TableHead className="cursor-pointer select-none" onClick={() => toggleSort("bank")}>Bank<SortIcon k="bank" /></TableHead>
              <TableHead className="cursor-pointer select-none" onClick={() => toggleSort("accountNo")}>Account No.<SortIcon k="accountNo" /></TableHead>
              <TableHead className="cursor-pointer select-none" onClick={() => toggleSort("currency")}>Currency<SortIcon k="currency" /></TableHead>
              <TableHead className="cursor-pointer select-none" onClick={() => toggleSort("type")}>Type<SortIcon k="type" /></TableHead>
              <TableHead className="text-center">Permission</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="text-sm text-emerald-600">{r.accountType}</TableCell>
                <TableCell className="text-sm">{r.bank}</TableCell>
                <TableCell className="text-sm font-mono text-emerald-600">{r.accountNo}</TableCell>
                <TableCell className="text-sm text-emerald-600">{r.currency}</TableCell>
                <TableCell className="text-sm text-emerald-600">{r.type}</TableCell>
                <TableCell className="text-center">
                  <Switch
                    checked={!!empPerms[r.id]}
                    onCheckedChange={(v) => setPerm(r.id, v)}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
