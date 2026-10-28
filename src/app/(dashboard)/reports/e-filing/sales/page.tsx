"use client"

import EFilingPage from "@/components/reports/EFilingPage"
import { mockEFilingSales } from "@/lib/mockData/reports/eFiling.mock"

export default function EFilingSalesPage() {
  return <EFilingPage title="Sales" type="Sales" records={mockEFilingSales} />
}
