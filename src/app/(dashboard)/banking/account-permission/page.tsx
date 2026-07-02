"use client"

import { useMemo, useState } from "react"
import { PageHeader } from "@/components/layout/PageHeader"
import { SearchSelect, type SearchSelectOption } from "@/components/shared/SearchSelect"
import { Checkbox } from "@/components/ui/checkbox"
import { Switch } from "@/components/ui/switch"
import { ArrowUp, ArrowDown, ChevronsUpDown } from "lucide-react"
import { mockUsers } from "@/lib/mockData/users.mock"
import { mockUSDAccounts, mockKHRAccounts, type BankAccount } from "@/lib/mockData/bankAccounts.mock"
import { mockTimeDeposits } from "@/lib/mockData/timeDeposits.mock"
import { mockLoans } from "@/lib/mockData/loans.mock"
import { toast } from "@/lib/ui/app-toast"
import { useTranslation } from "@/hooks/useTranslation"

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
  const { t } = useTranslation()
  const employees = useMemo(() => mockUsers.filter((u) => u.status === "Active"), [])
  const [selectedEmpId, setSelectedEmpId] = useState<string>(employees[0]?.id ?? "")
  const [permsByEmp, setPermsByEmp] = useState<Record<string, Record<string, boolean>>>(() => loadPermissions())

  const userOptions = useMemo<SearchSelectOption[]>(
    () => [
      { value: ALL_USERS, label: t("banking.accountPermission.allUsers") },
      ...employees.map((u) => ({ value: u.id, label: u.name, subtitle: u.role, keywords: `${u.name} ${u.role}` })),
    ],
    [employees, t]
  )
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
    toast.success(target ? t("banking.accountPermission.allEnabled") : t("banking.accountPermission.allDisabled"))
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
    <div className="flex flex-col h-full">
      <PageHeader title={t("banking.accountPermission.title")} className="border-b border-gray-200 pb-4 mb-4 shrink-0" />

      <div className="flex items-center justify-between mb-3 shrink-0">
        <SearchSelect
          value={selectedEmpId}
          onChange={setSelectedEmpId}
          options={userOptions}
          placeholder={t("banking.accountPermission.select")}
          emptyText={t("banking.accountPermission.noUserFound")}
          className="w-72"
        />
        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <Checkbox checked={allOn} onCheckedChange={toggleAll} />
          <span>{t("banking.accountPermission.selectAll")}</span>
        </label>
      </div>

      {/* Table — shared list-table concept (matches Account Inquiry) */}
      <div className="relative bg-white rounded-md border overflow-hidden flex flex-col min-h-0 flex-1">
        <div className="overflow-auto flex-1 min-h-0" style={{ WebkitOverflowScrolling: "touch" }}>
          <table className="w-full caption-bottom text-sm" style={{ minWidth: "max-content" }}>
            <thead>
              <tr className="border-b">
                <th className="sticky top-0 z-30 h-11 px-2 text-left align-middle text-xs font-semibold text-gray-700 bg-[#ecedef] cursor-pointer select-none whitespace-nowrap" onClick={() => toggleSort("accountType")}>{t("banking.accountPermission.colAccountType")}<SortIcon k="accountType" /></th>
                <th className="sticky top-0 z-30 h-11 px-2 text-left align-middle text-xs font-semibold text-gray-700 bg-[#ecedef] cursor-pointer select-none whitespace-nowrap" onClick={() => toggleSort("bank")}>{t("banking.accountPermission.colBank")}<SortIcon k="bank" /></th>
                <th className="sticky top-0 z-30 h-11 px-2 text-left align-middle text-xs font-semibold text-gray-700 bg-[#ecedef] cursor-pointer select-none whitespace-nowrap" onClick={() => toggleSort("accountNo")}>{t("banking.accountPermission.colAccountNo")}<SortIcon k="accountNo" /></th>
                <th className="sticky top-0 z-30 h-11 px-2 text-left align-middle text-xs font-semibold text-gray-700 bg-[#ecedef] cursor-pointer select-none whitespace-nowrap" onClick={() => toggleSort("currency")}>{t("banking.accountPermission.colCurrency")}<SortIcon k="currency" /></th>
                <th className="sticky top-0 z-30 h-11 px-2 text-left align-middle text-xs font-semibold text-gray-700 bg-[#ecedef] cursor-pointer select-none whitespace-nowrap" onClick={() => toggleSort("type")}>{t("banking.accountPermission.colType")}<SortIcon k="type" /></th>
                <th className="sticky top-0 z-30 h-11 px-2 text-center align-middle text-xs font-semibold text-gray-700 bg-[#ecedef] whitespace-nowrap">{t("banking.accountPermission.colPermission")}</th>
              </tr>
            </thead>
            <tbody className="[&_tr:last-child]:border-0">
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-gray-100 hover:bg-[#f2f9ff]">
                  <td className="px-2 py-3 align-middle text-xs whitespace-nowrap text-emerald-600">{r.accountType}</td>
                  <td className="px-2 py-3 align-middle text-xs whitespace-nowrap text-gray-700">{r.bank}</td>
                  <td className="px-2 py-3 align-middle text-xs whitespace-nowrap font-mono text-emerald-600">{r.accountNo}</td>
                  <td className="px-2 py-3 align-middle text-xs whitespace-nowrap text-emerald-600">{r.currency}</td>
                  <td className="px-2 py-3 align-middle text-xs whitespace-nowrap text-emerald-600">{r.type}</td>
                  <td className="px-2 py-3 align-middle text-center">
                    <Switch
                      checked={!!empPerms[r.id]}
                      onCheckedChange={(v) => setPerm(r.id, v)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
