"use client"

import EFilingPage from "@/components/reports/EFilingPage"
import { mockEFilingWithholding } from "@/lib/mockData/reports/eFiling.mock"

export default function EFilingWithholdingPage() {
  return <EFilingPage title="Withholding Tax" type="WithHolding" records={mockEFilingWithholding} />
}
