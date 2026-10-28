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
import type { EFilingRecord, EFilingType } from "@/lib/mockData/reports/eFiling.mock"
import { downloadEFilingTemplate } from "@/lib/efiling-download"

interface EFilingPageProps {
  title: string
  type: EFilingType
  records: EFilingRecord[]
  withRate?: boolean
  defaultRate?: number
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

export default function EFilingPage({ title, type, records, withRate = false, defaultRate = 4011 }: EFilingPageProps) {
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
      <div className="flex items-start justify-between mb-4">
        <h1 className="text-xl font-semibold text-gray-800">{title}</h1>
        <Link href="/reports">
          <Button variant="outline" size="sm" className="text-xs">
            <ArrowLeft className="h-3.5 w-3.5 mr-1" /> Back
          </Button>
        </Link>
      </div>

      {/* Filter row */}
      <div className="flex items-center gap-3 mb-4 pb-4 border-b">
        <Label className="text-sm text-gray-600">Inquiry Period</Label>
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
            <Button variant="outline" size="sm" className="ml-auto h-[30px] text-xs">Generate</Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-64 p-4">
            <p className="text-sm font-medium mb-3">Select Tax Year/Month</p>
            <div className="space-y-3 mb-4">
              <div className="flex items-center gap-2">
                <Label className="text-xs text-gray-600 w-20">
                  Tax Year <span className="text-red-500">●</span>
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
                  Tax Month <span className="text-red-500">●</span>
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
                    Rate <span className="text-red-500">●</span>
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
                Cancel
              </Button>
              <Button size="sm" className="h-[30px] text-xs" onClick={handleConfirm}>
                Confirm
              </Button>
            </div>
          </PopoverContent>
        </Popover>
      </div>

      {/* Table */}
      <div className="bg-white rounded-md border border-gray-200 overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-gray-50">
              <TableHead className="text-sm font-semibold">Type</TableHead>
              <TableHead className="text-sm font-semibold">Period</TableHead>
              {withRate && <TableHead className="text-sm font-semibold">Rate</TableHead>}
              <TableHead className="text-sm font-semibold">Last Download</TableHead>
              <TableHead className="text-sm font-semibold">Download by</TableHead>
              <TableHead className="text-sm font-semibold w-32">Download</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={withRate ? 6 : 5} className="text-center text-sm text-gray-400 py-8">
                  No records for {inquiryYear}
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((row) => (
                <TableRow key={row.id} className="hover:bg-gray-50">
                  <TableCell className="text-sm">{row.type}</TableCell>
                  <TableCell className="text-sm">{row.period}</TableCell>
                  {withRate && (
                    <TableCell className="text-sm">{row.rate ? fmtRate(row.rate) : ""}</TableCell>
                  )}
                  <TableCell className="text-sm text-gray-600">{row.lastDownload}</TableCell>
                  <TableCell className="text-sm">{row.downloadBy}</TableCell>
                  <TableCell>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-[30px] text-xs text-blue-600 border-blue-300 hover:bg-blue-50"
                      onClick={() => downloadEFilingTemplate(row.type, row.period)}
                    >
                      <Download className="h-3 w-3 mr-1" /> Download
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
