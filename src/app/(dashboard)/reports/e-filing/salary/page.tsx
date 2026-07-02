"use client"

import { useMemo } from "react"
import EFilingPage from "@/components/reports/EFilingPage"
import { mockPayrolls } from "@/lib/mockData/payrolls.mock"
import type { EFilingRecord } from "@/lib/mockData/reports/eFiling.mock"

export default function EFilingSalaryPage() {
  const records = useMemo<EFilingRecord[]>(() => {
    const seen = new Set<string>()
    return mockPayrolls
      .map((p) => {
        const [mm, yyyy] = p.monthYear.split("-")
        const period = `${yyyy}-${mm}`
        return { id: p.id, type: "Salary" as const, period, lastDownload: "", downloadBy: "" }
      })
      .filter((r) => {
        if (seen.has(r.period)) return false
        seen.add(r.period)
        return true
      })
      .sort((a, b) => b.period.localeCompare(a.period))
  }, [])

  return (
    <EFilingPage
      title="Salary"
      type="Salary"
      records={records}
      withRate
      defaultRate={4011}
    />
  )
}
