"use client"

import { useMemo, useState } from "react"
import { useAuthStore } from "@/stores/authStore"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ArrowLeft, Download } from "lucide-react"
import { PageHeader } from "@/components/layout/PageHeader"
import type { EFilingRecord, EFilingType } from "@/lib/mockData/reports/eFiling.mock"
import { downloadEFilingTemplate } from "@/lib/efiling-download"
import { useTranslation, type TranslationKey } from "@/hooks/useTranslation"

interface EFilingPageProps {
  title: string
  type: EFilingType
  records: EFilingRecord[]
  withRate?: boolean
  defaultRate?: number
}

const TYPE_LABEL_KEY: Record<EFilingType, TranslationKey> = {
  Sales: "reports.efiling.sales",
  Purchases: "reports.efiling.purchases",
  Salary: "reports.efiling.salary",
  WithHolding: "reports.efiling.withholdingTax",
}

const MONTHS = ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12"]
const YEARS = ["2026", "2025", "2024", "2023", "2022"]

function fmtRate(v: number) {
  return `R${v.toLocaleString("en-US")}`
}

function nowStamp() {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

export default function EFilingPage({ type, records, withRate = false, defaultRate = 4011 }: EFilingPageProps) {
  const { t } = useTranslation()
  const currentUserName = useAuthStore((s) => s.user?.name)
  const [inquiryYear, setInquiryYear] = useState("2022")
  const [rows, setRows] = useState<EFilingRecord[]>(records)

  // Popover state
  const [open, setOpen] = useState(false)
  const [genYear, setGenYear] = useState("2022")
  const [genMonth, setGenMonth] = useState("01")
  const [genRate, setGenRate] = useState(String(defaultRate))

  const filtered = useMemo(
    () => rows.filter((r) => r.period.startsWith(inquiryYear)),
    [rows, inquiryYear],
  )

  function handleConfirm() {
    const period = `${genYear}-${genMonth}`
    const newRow: EFilingRecord = {
      id: `gen-${Date.now()}`,
      type,
      period,
      lastDownload: nowStamp(),
      downloadBy: currentUserName ?? "—",
      ...(withRate ? { rate: Number(genRate.replace(/[^\d.]/g, "")) || defaultRate } : {}),
    }
    setRows((prev) => [newRow, ...prev])
    setOpen(false)
  }

  function handleCancel() {
    setOpen(false)
  }

  return (
    <div>
      {/* Top header */}
      <PageHeader
        title={t(TYPE_LABEL_KEY[type])}
        className="border-b border-gray-200 pb-4 mb-4"
        action={
          <Link href="/reports">
            <Button variant="outline" size="sm" className="text-xs border-[#0069B9]">
              <ArrowLeft className="h-3.5 w-3.5 mr-1" /> {t("common.back")}
            </Button>
          </Link>
        }
      />

      {/* Filter row */}
      <div className="flex items-center gap-3 mb-4">
        <Label className="text-sm text-gray-600">{t("reports.efiling.inquiryPeriod")}</Label>
        <Select value={inquiryYear} onValueChange={setInquiryYear}>
          <SelectTrigger className="w-28">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {YEARS.map((y) => (
              <SelectItem key={y} value={y}>{y}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm" className="ml-auto h-[30px] text-xs">{t("reports.efiling.generate")}</Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-64 p-4">
            <p className="text-sm font-medium mb-3">{t("reports.efiling.selectTaxYearMonth")}</p>
            <div className="space-y-3 mb-4">
              <div className="flex items-center gap-2">
                <Label className="text-xs text-gray-600 w-20">
                  {t("reports.efiling.taxYear")} <span className="text-red-500">●</span>
                </Label>
                <Select value={genYear} onValueChange={setGenYear}>
                  <SelectTrigger className="flex-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {YEARS.map((y) => (
                      <SelectItem key={y} value={y}>{y}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center gap-2">
                <Label className="text-xs text-gray-600 w-20">
                  {t("reports.efiling.taxMonth")} <span className="text-red-500">●</span>
                </Label>
                <Select value={genMonth} onValueChange={setGenMonth}>
                  <SelectTrigger className="flex-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {MONTHS.map((m) => (
                      <SelectItem key={m} value={m}>{m}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {withRate && (
                <div className="flex items-center gap-2">
                  <Label className="text-xs text-gray-600 w-20">
                    {t("reports.efiling.rate")} <span className="text-red-500">●</span>
                  </Label>
                  <Input
                    value={genRate}
                    onChange={(e) => setGenRate(e.target.value)}
                    className="h-[30px] text-xs flex-1 text-right"
                  />
                </div>
              )}
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" className="h-[30px] text-xs" onClick={handleCancel}>
                {t("common.cancel")}
              </Button>
              <Button size="sm" className="h-[30px] text-xs" onClick={handleConfirm}>
                {t("common.confirm")}
              </Button>
            </div>
          </PopoverContent>
        </Popover>
      </div>

      {/* Table */}
      <div className="bg-white rounded-md border border-gray-200 overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-[#ecedef] hover:bg-[#ecedef]">
              <TableHead className="h-11 text-xs font-semibold text-gray-700">{t("reports.efiling.colType")}</TableHead>
              <TableHead className="h-11 text-xs font-semibold text-gray-700">{t("reports.efiling.colPeriod")}</TableHead>
              {withRate && <TableHead className="h-11 text-xs font-semibold text-gray-700">{t("reports.efiling.colRate")}</TableHead>}
              <TableHead className="h-11 text-xs font-semibold text-gray-700">{t("reports.efiling.colLastDownload")}</TableHead>
              <TableHead className="h-11 text-xs font-semibold text-gray-700">{t("reports.efiling.colDownloadBy")}</TableHead>
              <TableHead className="h-11 text-xs font-semibold text-gray-700 w-32">{t("reports.efiling.colDownload")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={withRate ? 6 : 5} className="text-center text-xs text-gray-400">
                  <div className="flex items-center justify-center h-[200px]">{t("reports.efiling.noRecords", { year: inquiryYear })}</div>
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((row) => (
                <TableRow key={row.id} className="hover:bg-[#f2f9ff]">
                  <TableCell className="py-3 text-xs text-gray-700">{t(TYPE_LABEL_KEY[row.type])}</TableCell>
                  <TableCell className="py-3 text-xs text-gray-700">{row.period}</TableCell>
                  {withRate && (
                    <TableCell className="py-3 text-xs text-gray-700">{row.rate ? fmtRate(row.rate) : ""}</TableCell>
                  )}
                  <TableCell className="py-3 text-xs text-gray-600">{row.lastDownload}</TableCell>
                  <TableCell className="py-3 text-xs text-gray-700">{row.downloadBy}</TableCell>
                  <TableCell className="py-3">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-[30px] text-xs text-blue-600 border-blue-300 hover:bg-blue-50"
                      onClick={() => downloadEFilingTemplate(row.type, row.period)}
                    >
                      <Download className="h-3 w-3 mr-1" /> {t("reports.efiling.download")}
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
