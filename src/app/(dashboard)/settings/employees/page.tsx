"use client"

import { useState, useMemo, useCallback } from "react"
import { useRouter } from "next/navigation"
import { PageHeader } from "@/components/layout/PageHeader"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { SearchInput } from "@/components/shared/SearchInput"
import { UploadModal } from "@/components/ui/upload-modal"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import { Switch } from "@/components/ui/switch"
import { Skeleton } from "@/components/ui/skeleton"
import { Plus, Upload } from "lucide-react"
import { useEmployeesStore } from "@/stores/employeesStore"
import { usePersistedState } from "@/hooks/usePersistedState"
import { cn } from "@/lib/utils"
import { toast } from "sonner"
import { useTranslation } from "@/hooks/useTranslation"

type FilterTab = "all" | "subscribed" | "non-subscribed"

export default function EmployeesPage() {
  const { t } = useTranslation()
  const router = useRouter()
  const [search, setSearch] = usePersistedState<string>("wabooks_employees_filter_search", "")
  const [filterTab, setFilterTab] = usePersistedState<FilterTab>("wabooks_employees_filter_tab", "all")
  const [showUpload, setShowUpload] = useState(false)
  const employees = useEmployeesStore((s) => s.employees)
  const updateEmployee = useEmployeesStore((s) => s.updateEmployee)
  const hydrated = useEmployeesStore((s) => s._hasHydrated)

  const toggleSubscribed = useCallback((id: string, current: boolean) => {
    updateEmployee(id, { subscribed: !current })
    toast.success(t(current ? "settings.employees.toasts.unsubscribed" : "settings.employees.toasts.subscribed"))
  }, [updateEmployee, t])

  const handleUpload = useCallback(async (file: File) => {
    await new Promise(r => setTimeout(r, 800))
    toast.success(`Imported ${file.name}`)
  }, [])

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

  const subscribedCount = employees.filter(e => e.subscribed).length
  const nonSubscribedCount = employees.filter(e => !e.subscribed).length

  return (
    <div>
      <PageHeader title={t("settings.employees.title")} description={t("settings.employees.subtitle")} />

      <div className="flex items-center justify-between mb-4">
        <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
          {([["all", t("settings.employees.tabs.all"), employees.length], ["subscribed", t("settings.employees.tabs.subscribed"), subscribedCount], ["non-subscribed", t("settings.employees.tabs.nonSubscribed"), nonSubscribedCount]] as const).map(([key, label, count]) => (
            <button key={key} onClick={() => setFilterTab(key as typeof filterTab)} className={cn("px-3 py-1 text-sm rounded-md", filterTab === key ? "bg-white shadow-sm font-medium" : "text-gray-500")}>{label} [{hydrated ? count : "—"}]</button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <SearchInput placeholder={t("settings.employees.search")} initialValue={search} onSearch={setSearch} className="w-56" />
          <Button variant="outline" size="sm" onClick={() => setShowUpload(true)}><Upload className="h-4 w-4 mr-1" /> {t("settings.actions.upload")}</Button>
          <Button size="sm" className="bg-[#0069B9] hover:bg-[#0057A0]" onClick={() => router.push("/settings/employees/add")}><Plus className="h-4 w-4 mr-1" /> {t("settings.actions.add")}</Button>
        </div>
      </div>

      <div className="bg-white rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead></TableHead>
              <TableHead>{t("settings.employees.columns.name")}</TableHead>
              <TableHead>{t("settings.employees.columns.position")}</TableHead>
              <TableHead>{t("settings.employees.columns.mobileNo")}</TableHead>
              <TableHead>{t("settings.employees.columns.officeNo")}</TableHead>
              <TableHead>{t("settings.employees.columns.email")}</TableHead>
              <TableHead className="text-right">{t("settings.employees.columns.subscribed")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {!hydrated
              ? Array.from({ length: 6 }).map((_, i) => (
                  <TableRow key={`skeleton-${i}`}>
                    <TableCell><Skeleton className="h-9 w-9 rounded-full" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-28" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-40" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-5 w-9 ml-auto" /></TableCell>
                  </TableRow>
                ))
              : filtered.map(emp => (
                <TableRow key={emp.id} className="cursor-pointer hover:bg-gray-50" onClick={() => router.push(`/settings/employees/${emp.id}`)}>
                  <TableCell>
                    <Avatar className="h-9 w-9">
                      <AvatarFallback className="text-xs bg-blue-50 text-blue-600">
                        {emp.nameEn.given[0]}{emp.nameEn.family[0]}
                      </AvatarFallback>
                    </Avatar>
                  </TableCell>
                  <TableCell>
                    <div>
                      <span className="text-sm font-medium">{emp.nameEn.given} {emp.nameEn.family}</span>
                      <span className="block text-xs text-gray-400 font-khmer">{emp.nameKh.given} {emp.nameKh.family}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-gray-600">{emp.position}</TableCell>
                  <TableCell className="text-sm text-gray-600">{emp.mobileNo}</TableCell>
                  <TableCell className="text-sm text-gray-600">{emp.officeNo || "—"}</TableCell>
                  <TableCell className="text-sm text-gray-600">{emp.email}</TableCell>
                  <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                    <Switch
                      checked={emp.subscribed}
                      onCheckedChange={() => toggleSubscribed(emp.id, emp.subscribed)}
                    />
                  </TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </div>

      <UploadModal
        open={showUpload}
        onOpenChange={setShowUpload}
        title={t("settings.employees.uploadTitle")}
        acceptedTypes={[".xlsx", ".xls", ".csv"]}
        onUpload={handleUpload}
        templateUrl="/templates/WABOOKS_Sample_Employee_upload_EN.xls"
        templateFileName="WABOOKS_Sample_Employee_upload_EN.xls"
      />
    </div>
  )
}
