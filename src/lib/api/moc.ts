import { mockMoCCompanies } from "@/lib/mockData/moc.mock"
import type { MoCCompany } from "@/types/moc.types"

export async function searchMoCCompanies(
  query: string
): Promise<MoCCompany[]> {
  await new Promise((resolve) => setTimeout(resolve, 800))

  if (!query.trim()) return []

  const q = query.toLowerCase()
  return mockMoCCompanies.filter(
    (company) =>
      company.businessNameEn.toLowerCase().includes(q) ||
      company.businessNameKh.includes(query)
  )
}
