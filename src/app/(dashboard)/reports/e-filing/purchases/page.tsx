"use client"

import EFilingPage from "@/components/reports/EFilingPage"
import { mockEFilingPurchases } from "@/lib/mockData/reports/eFiling.mock"

export default function EFilingPurchasesPage() {
  return <EFilingPage title="Purchases" type="Purchases" records={mockEFilingPurchases} />
}
