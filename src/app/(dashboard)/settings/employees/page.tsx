"use client"

import { useState, useMemo, useEffect } from "react"
import { useRouter } from "next/navigation"
import { PageHeader } from "@/components/layout/PageHeader"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { SearchInput } from "@/components/shared/SearchInput"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import { Skeleton } from "@/components/ui/skeleton"
import { V1Pagination } from "@/components/shared/V1Pagination"
import { useEmployeesStore } from "@/stores/employeesStore"
import { usePersistedState } from "@/hooks/usePersistedState"
import { cn } from "@/lib/utils"
import { useTranslation } from "@/hooks/useTranslation"

type FilterTab = "all" | "subscribed" | "non-subscribed"

export default function EmployeesPage() {
  const { t } = useTranslation()
  const router = useRouter()
  const [search, setSearch] = usePersistedState<string>("wabooks_employees_filter_search", "")
  const [filterTab, setFilterTab] = usePersistedState<FilterTab>("wabooks_employees_filter_tab", "all")
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(15)
  const employees = useEmployeesStore((s) => s.employees)
  const hydrated = useEmployeesStore((s) => s._hasHydrated)

  const filtered = useMemo(() => {
    let result = [...employees]
    if (filterTab === "subscribed") result = result.filter(e => e.subscribed)
    else if (filterTab === "non-subscribed") result = result.filter(e => !e.subscribed)
    if (search) {
      const q = search.toLowerCase()
      result = result.filter(e =>
        `${e.nameEn.given} ${e.nameEn.family}`.toLowerCase().includes(q) ||
        e.email.toLowerCase().includes(q) ||
        e.position.toLowerCase().includes(q)
      )
    }
    return result
  }, [employees, filterTab, search])

  // Reset to first page whenever the filter/search narrows the result set
  useEffect(() => {
    setPage(1)
  }, [filterTab, search, pageSize])

  const paginated = useMemo(
    () => filtered.slice((page - 1) * pageSize, page * pageSize),
    [filtered, page, pageSize]
  )

  const subscribedCount = employees.filter(e => e.subscribed).length
  const nonSubscribedCount = employees.filter(e => !e.subscribed).length

  return (
    <div className="flex flex-col h-full">
      <PageHeader
        title={t("settings.employees.title")}
        className="border-b border-gray-200 pb-4 mb-4"
        action={
          <>
            <Button variant="outline" size="sm" onClick={() => router.push("/settings/employees/upload")} className="w-24 border-[#0069B9] hover:bg-[#0069B9]/5">{t("settings.actions.upload")}</Button>
            <Button size="sm" className="w-24 bg-[#0069B9] hover:bg-[#0057A0] !text-white hover:!text-white" onClick={() => router.push("/settings/employees/add")}>{t("settings.actions.add")}</Button>
          </>
        }
      />

      <div className="flex items-center justify-between mb-4 shrink-0">
        <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
          {([["all", t("settings.employees.tabs.all"), employees.length], ["subscribed", t("settings.employees.tabs.subscribed"), subscribedCount], ["non-subscribed", t("settings.employees.tabs.nonSubscribed"), nonSubscribedCount]] as const).map(([key, label, count]) => (
            <button key={key} onClick={() => setFilterTab(key as typeof filterTab)} className={cn("px-3 py-1 text-sm rounded-md", filterTab === key ? "bg-white shadow-xs font-medium" : "text-gray-500")}>{label} [{hydrated ? count : "—"}]</button>
          ))}
        </div>
        <SearchInput placeholder={t("settings.employees.search")} initialValue={search} onSearch={setSearch} className="w-56" />
      </div>

      <div className="bg-white rounded-md border flex-1 min-h-0 overflow-hidden [&>div]:max-h-full [&>div]:overflow-y-auto">
        <Table className="border-separate border-spacing-0">
          <TableHeader className="sticky top-0 z-10">
            <TableRow className="bg-[#ecedef] hover:bg-[#ecedef] [&>th]:bg-[#ecedef] [&>th]:border-b [&>th]:border-gray-200">
              <TableHead className="h-11 text-xs font-semibold text-gray-700"></TableHead>
              <TableHead className="h-11 text-xs font-semibold text-gray-700">{t("settings.employees.columns.name")}</TableHead>
              <TableHead className="h-11 text-xs font-semibold text-gray-700">{t("settings.employees.columns.position")}</TableHead>
              <TableHead className="h-11 text-xs font-semibold text-gray-700">{t("settings.employees.columns.mobileNo")}</TableHead>
              <TableHead className="h-11 text-xs font-semibold text-gray-700">{t("settings.employees.columns.officeNo")}</TableHead>
              <TableHead className="h-11 text-xs font-semibold text-gray-700">{t("settings.employees.columns.email")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className="[&_td]:border-b [&_td]:border-gray-100">
            {!hydrated
              ? Array.from({ length: 6 }).map((_, i) => (
                  <TableRow key={`skeleton-${i}`}>
                    <TableCell><Skeleton className="h-9 w-9 rounded-full" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-28" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-40" /></TableCell>
                  </TableRow>
                ))
              : filtered.length === 0
              ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-gray-400">
                    <div className="flex items-center justify-center h-[350px]">
                      <div className="leading-relaxed">
                        {t("settings.employees.empty.title")}
                        <br />
                        {t("settings.employees.empty.before")} <span className="text-[#0069B9]">{t("settings.actions.add")}</span> {t("settings.employees.empty.after")}
                      </div>
                    </div>
                  </TableCell>
                </TableRow>
              )
              : paginated.map(emp => (
                <TableRow key={emp.id} className="cursor-pointer border-gray-100 hover:bg-[#f2f9ff]" onClick={() => router.push(`/settings/employees/${emp.id}`)}>
                  <TableCell className="py-3">
                    <Avatar className="h-9 w-9">
                      <AvatarFallback className="text-xs bg-blue-50 text-blue-600">
                        {emp.nameEn.given[0]}{emp.nameEn.family[0]}
                      </AvatarFallback>
                    </Avatar>
                  </TableCell>
                  <TableCell className="py-3">
                    <div>
                      <span className="text-xs font-medium text-gray-800">{emp.nameEn.given} {emp.nameEn.family}</span>
                      <span className="block text-xs text-gray-400 font-khmer">{emp.nameKh.given} {emp.nameKh.family}</span>
                    </div>
                  </TableCell>
                  <TableCell className="py-3 text-xs text-gray-600">{emp.position}</TableCell>
                  <TableCell className="py-3 text-xs text-gray-600">{emp.mobileNo}</TableCell>
                  <TableCell className="py-3 text-xs text-gray-600">{emp.officeNo || "—"}</TableCell>
                  <TableCell className="py-3 text-xs text-gray-600">{emp.email}</TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </div>

      {hydrated && filtered.length > 0 && (
        <V1Pagination
          page={page}
          pageSize={pageSize}
          totalItems={filtered.length}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      )}
    </div>
  )
}
