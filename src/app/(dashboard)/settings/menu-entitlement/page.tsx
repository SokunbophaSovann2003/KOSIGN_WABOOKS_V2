"use client"

import { useCallback, useMemo, useState } from "react"
import { PageHeader } from "@/components/layout/PageHeader"
import { Switch } from "@/components/ui/switch"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import {
  TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import { useTranslation, type TranslationKey } from "@/hooks/useTranslation"
import { useEmployeesStore } from "@/stores/employeesStore"
import { useMenuEntitlementStore } from "@/stores/menuEntitlementStore"
import { toast } from "@/lib/ui/app-toast"

interface MenuRow {
  section: string
  subsection: string
  /** i18n key suffix for the menu item label (under settings.menuEntitlement.items) */
  item?: string
  key: string
}

const MENU_ROWS: MenuRow[] = [
  { section: "contacts", subsection: "contactsInquiry", key: "contactsInquiry" },
  { section: "contacts", subsection: "contactsManagement", item: "quotation", key: "quotation" },
  { section: "contacts", subsection: "contactsManagement", item: "purchaseOrder", key: "purchaseOrder" },
  { section: "salesExpenses", subsection: "sales", item: "invoice", key: "invoice" },
  { section: "salesExpenses", subsection: "expenses", item: "bill", key: "bill" },
  { section: "salesExpenses", subsection: "expenses", item: "receipts", key: "receipts" },
  { section: "salesExpenses", subsection: "cash", item: "cashBook", key: "cashBook" },
  { section: "salesExpenses", subsection: "cash", item: "advances", key: "advances" },
  { section: "salesExpenses", subsection: "payroll", item: "payrollBook", key: "payrollBook" },
  { section: "salesExpenses", subsection: "approvals", item: "approvals", key: "approvals" },
  { section: "banking", subsection: "currentSavingsUsd", item: "accountInquiry", key: "usdAccountInquiry" },
  { section: "banking", subsection: "currentSavingsUsd", item: "transactionHistory", key: "usdTransactionHistory" },
  { section: "banking", subsection: "currentSavingsUsd", item: "creditConfirmation", key: "usdCreditConfirmation" },
  { section: "banking", subsection: "currentSavingsUsd", item: "debitConfirmation", key: "usdDebitConfirmation" },
  { section: "banking", subsection: "currentSavingsKhr", item: "accountInquiry", key: "khrAccountInquiry" },
  { section: "banking", subsection: "currentSavingsKhr", item: "transactionHistory", key: "khrTransactionHistory" },
  { section: "banking", subsection: "currentSavingsKhr", item: "creditConfirmation", key: "khrCreditConfirmation" },
  { section: "banking", subsection: "currentSavingsKhr", item: "debitConfirmation", key: "khrDebitConfirmation" },
  { section: "banking", subsection: "otherAccounts", item: "timeDeposit", key: "timeDeposit" },
  { section: "banking", subsection: "otherAccounts", item: "loan", key: "loan" },
  { section: "banking", subsection: "otherAccounts", item: "cheque", key: "cheque" },
  { section: "banking", subsection: "bankAdmin", item: "accountManagement", key: "accountManagement" },
  { section: "banking", subsection: "bankAdmin", item: "accountPermission", key: "accountPermission" },
  { section: "reports", subsection: "bankingReports", item: "reportDailyCash", key: "reportDailyCash" },
  { section: "reports", subsection: "bankingReports", item: "reportDailyFinancial", key: "reportDailyFinancial" },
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
        className="border-b border-gray-200 pb-4 mb-4"
      />

      <div>
        <div className="flex items-center justify-between mb-4 gap-4">
            <div className="w-72">
              <Select
                value={selectedUserId}
                onValueChange={(v) => setSelectedUserId(v)}
              >
                <SelectTrigger className="!font-normal data-[placeholder]:!text-muted-foreground">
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

          <div className="relative rounded-md border bg-white overflow-auto max-h-[calc(100vh-220px)]">
          <table className="w-full caption-bottom text-sm">
            <TableHeader className="sticky top-0 z-10">
              <TableRow className="bg-[#ecedef] hover:bg-[#ecedef]">
                <TableHead className="w-40 h-11 text-xs font-semibold text-gray-700">
                  {t("settings.menuEntitlement.columns.section")}
                </TableHead>
                <TableHead className="w-56 h-11 text-xs font-semibold text-gray-700">
                  {t("settings.menuEntitlement.columns.subsection")}
                </TableHead>
                <TableHead className="w-48 h-11 text-xs font-semibold text-gray-700">
                  {t("settings.menuEntitlement.columns.item")}
                </TableHead>
                <TableHead className="h-11 text-xs font-semibold text-gray-700">
                  {t("settings.menuEntitlement.columns.description")}
                </TableHead>
                <TableHead className="w-24 h-11 text-xs font-semibold text-gray-700 text-right">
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
                      className="align-top font-medium text-gray-700"
                    >
                      {t(`settings.menuEntitlement.sections.${row.section}` as TranslationKey)}
                    </TableCell>
                  )}
                  {row.isFirstSubsection && (
                    <TableCell
                      rowSpan={row.subsectionSpan}
                      className="align-top text-gray-700"
                    >
                      {t(`settings.menuEntitlement.subsections.${row.subsection}` as TranslationKey)}
                    </TableCell>
                  )}
                  <TableCell className="text-gray-700">
                    {row.item
                      ? t(`settings.menuEntitlement.items.${row.item}` as TranslationKey)
                      : ""}
                  </TableCell>
                  <TableCell className="text-gray-500 text-sm">
                    {t(`settings.menuEntitlement.descriptions.${row.key}` as TranslationKey)}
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
          </table>
          </div>
      </div>
    </div>
  )
}
