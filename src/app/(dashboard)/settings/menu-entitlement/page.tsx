"use client"

import { useCallback, useMemo, useState } from "react"
import { PageHeader } from "@/components/layout/PageHeader"
import { Card, CardContent } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import { useTranslation } from "@/hooks/useTranslation"
import { useEmployeesStore } from "@/stores/employeesStore"
import { useMenuEntitlementStore } from "@/stores/menuEntitlementStore"
import { toast } from "sonner"

interface MenuRow {
  section: string
  subsection: string
  item?: string
  key: string
  description: string
}

const MENU_ROWS: MenuRow[] = [
  { section: "Contacts", subsection: "Contacts Inquiry", key: "contactsInquiry", description: "Manage Contacts Information, Activities, Memo, and Map" },
  { section: "Contacts", subsection: "Contacts Management", item: "Quotation", key: "quotation", description: "Create/Inquire Quotations" },
  { section: "Contacts", subsection: "Contacts Management", item: "Purchase Order", key: "purchaseOrder", description: "Create/Inquire Purchase Order" },
  { section: "Sales/Expenses", subsection: "Sales", item: "Invoice", key: "invoice", description: "Create/Inquire Invoice" },
  { section: "Sales/Expenses", subsection: "Expenses", item: "Bill", key: "bill", description: "Add/Inquire Bill" },
  { section: "Sales/Expenses", subsection: "Expenses", item: "Receipts", key: "receipts", description: "Create/Inquire Receipts" },
  { section: "Sales/Expenses", subsection: "Cash", item: "Cash Book", key: "cashBook", description: "Register/Inquire Cash Transactions" },
  { section: "Sales/Expenses", subsection: "Cash", item: "Advances", key: "advances", description: "Register/Inquire Advances Ledger, Transactions" },
  { section: "Sales/Expenses", subsection: "Payroll", item: "Payroll Book", key: "payrollBook", description: "Add Payroll Book" },
  { section: "Sales/Expenses", subsection: "Approvals", item: "Approvals", key: "approvals", description: "Create/Inquire Expense Approval Request" },
  { section: "Banking", subsection: "Current & Savings (USD)", item: "Account Inquiry", key: "usdAccountInquiry", description: "USD Account Balance Inquiry for Current Accounts" },
  { section: "Banking", subsection: "Current & Savings (USD)", item: "Transaction History", key: "usdTransactionHistory", description: "USD Account Transaction History for Current Accounts" },
  { section: "Banking", subsection: "Current & Savings (USD)", item: "[Credit Confirmation]", key: "usdCreditConfirmation", description: "USD Confirm the Collections from credit transaction history, Auto Sort" },
  { section: "Banking", subsection: "Current & Savings (USD)", item: "[Debit Confirmation]", key: "usdDebitConfirmation", description: "USD Confirm the Payments from debit transaction history, Auto Sort" },
  { section: "Banking", subsection: "Current & Savings (KHR)", item: "Account Inquiry", key: "khrAccountInquiry", description: "KHR Account Balance Inquiry for Current Accounts" },
  { section: "Banking", subsection: "Current & Savings (KHR)", item: "Transaction History", key: "khrTransactionHistory", description: "KHR Account Transaction History for Current Accounts" },
  { section: "Banking", subsection: "Current & Savings (KHR)", item: "[Credit Confirmation]", key: "khrCreditConfirmation", description: "KHR Confirm the Collections from credit transaction history, Auto Sort" },
  { section: "Banking", subsection: "Current & Savings (KHR)", item: "[Debit Confirmation]", key: "khrDebitConfirmation", description: "KHR Confirm the Payments from debit transaction history, Auto Sort" },
  { section: "Banking", subsection: "Other Accounts", item: "Time Deposit", key: "timeDeposit", description: "Manage Time Deposit Accounts and Installments" },
  { section: "Banking", subsection: "Other Accounts", item: "Loan", key: "loan", description: "Manage Loan Accounts and Repayments" },
  { section: "Banking", subsection: "Other Accounts", item: "Cheque", key: "cheque", description: "Issue and Track Cheques" },
  { section: "Banking", subsection: "Bank Admin", item: "Account Management", key: "accountManagement", description: "Manage Bank Accounts (active/inactive, ordering)" },
  { section: "Banking", subsection: "Bank Admin", item: "Account Permission", key: "accountPermission", description: "Per-account access permissions for users" },
  { section: "Reports", subsection: "Banking Reports", item: "Daily Cash", key: "reportDailyCash", description: "Daily Cash Position Report" },
  { section: "Reports", subsection: "Banking Reports", item: "Daily Financial", key: "reportDailyFinancial", description: "Daily Financial Summary Report" },
]

type UserPermissions = Record<string, boolean>

export default function MenuEntitlementPage() {
  const { t } = useTranslation()
  const employees = useEmployeesStore((s) => s.employees)
  const subscribedUsers = useMemo(
    () => employees.filter((e) => e.subscribed && e.status === "Active"),
    [employees]
  )

  const permissionsByUser = useMenuEntitlementStore((s) => s.permissionsByUser)
  const setUserMenu = useMenuEntitlementStore((s) => s.setUserMenu)
  const setUserAll = useMenuEntitlementStore((s) => s.setUserAll)
  const [selectedUserId, setSelectedUserId] = useState<string | undefined>()

  const userPerms: UserPermissions = selectedUserId
    ? permissionsByUser[selectedUserId] ?? {}
    : {}
  const allEnabled = !!selectedUserId && MENU_ROWS.every((r) => userPerms[r.key])

  const togglePerm = useCallback(
    (key: string, value: boolean) => {
      if (!selectedUserId) {
        toast.error(t("settings.menuEntitlement.noUserSelected"))
        return
      }
      setUserMenu(selectedUserId, key, value)
      toast.success(t("settings.menuEntitlement.toasts.saved"))
    },
    [selectedUserId, setUserMenu, t]
  )

  const toggleAll = useCallback(
    (value: boolean) => {
      if (!selectedUserId) {
        toast.error(t("settings.menuEntitlement.noUserSelected"))
        return
      }
      const next: UserPermissions = {}
      MENU_ROWS.forEach((r) => {
        next[r.key] = value
      })
      setUserAll(selectedUserId, next)
      toast.success(
        value
          ? t("settings.menuEntitlement.toasts.selectAllOn")
          : t("settings.menuEntitlement.toasts.selectAllOff")
      )
    },
    [selectedUserId, setUserAll, t]
  )

  const rowsWithSpan = useMemo(() => {
    return MENU_ROWS.map((row, i) => {
      const prev = i > 0 ? MENU_ROWS[i - 1] : undefined
      const isFirstSection = !prev || prev.section !== row.section
      const isFirstSubsection =
        !prev || prev.section !== row.section || prev.subsection !== row.subsection
      const sectionSpan = isFirstSection
        ? MENU_ROWS.filter((r) => r.section === row.section).length
        : 0
      const subsectionSpan = isFirstSubsection
        ? MENU_ROWS.filter(
            (r) => r.section === row.section && r.subsection === row.subsection
          ).length
        : 0
      return { ...row, isFirstSection, sectionSpan, isFirstSubsection, subsectionSpan }
    })
  }, [])

  return (
    <div>
      <PageHeader
        title={t("settings.menuEntitlement.title")}
        description={t("settings.menuEntitlement.subtitle")}
      />

      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between mb-4 gap-4">
            <div className="w-72">
              <Select
                value={selectedUserId}
                onValueChange={(v) => setSelectedUserId(v)}
              >
                <SelectTrigger>
                  <SelectValue
                    placeholder={t("settings.menuEntitlement.selectUserPlaceholder")}
                  />
                </SelectTrigger>
                <SelectContent>
                  {subscribedUsers.map((u) => (
                    <SelectItem key={u.id} value={u.id}>
                      {`${u.nameEn.family} ${u.nameEn.given}`.trim()}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2">
              <Checkbox
                id="select-all"
                checked={allEnabled}
                disabled={!selectedUserId}
                onCheckedChange={(v) => toggleAll(!!v)}
              />
              <Label htmlFor="select-all" className="text-sm cursor-pointer">
                {t("settings.menuEntitlement.selectAll")}
              </Label>
            </div>
          </div>

          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50">
                <TableHead className="w-40">
                  {t("settings.menuEntitlement.columns.section")}
                </TableHead>
                <TableHead className="w-56">
                  {t("settings.menuEntitlement.columns.subsection")}
                </TableHead>
                <TableHead className="w-48">
                  {t("settings.menuEntitlement.columns.item")}
                </TableHead>
                <TableHead>
                  {t("settings.menuEntitlement.columns.description")}
                </TableHead>
                <TableHead className="w-24 text-right">
                  {t("settings.menuEntitlement.columns.access")}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rowsWithSpan.map((row) => (
                <TableRow key={row.key}>
                  {row.isFirstSection && (
                    <TableCell
                      rowSpan={row.sectionSpan}
                      className="align-top font-medium text-gray-700 border-r"
                    >
                      {row.section}
                    </TableCell>
                  )}
                  {row.isFirstSubsection && (
                    <TableCell
                      rowSpan={row.subsectionSpan}
                      className="align-top text-gray-700 border-r"
                    >
                      {row.subsection}
                    </TableCell>
                  )}
                  <TableCell className="text-gray-700">{row.item ?? ""}</TableCell>
                  <TableCell className="text-gray-500 text-sm">
                    {row.description}
                  </TableCell>
                  <TableCell className="text-right">
                    <Switch
                      checked={!!userPerms[row.key]}
                      disabled={!selectedUserId}
                      onCheckedChange={(v) => togglePerm(row.key, v)}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
