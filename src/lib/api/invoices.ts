import { mockInvoices } from "@/lib/mockData/invoices.mock"
import type { Invoice } from "@/lib/mockData/invoices.mock"
import type { PaginatedResponse } from "@/types/common"

export async function getInvoices(params?: {
  page?: number
  pageSize?: number
  search?: string
  status?: string
  type?: string
}): Promise<PaginatedResponse<Invoice>> {
  await new Promise((resolve) => setTimeout(resolve, 300))

  let filtered = [...mockInvoices]

  if (params?.search) {
    const search = params.search.toLowerCase()
    filtered = filtered.filter(
      (inv) =>
        inv.invoiceNo.toLowerCase().includes(search) ||
        inv.contactName.toLowerCase().includes(search)
    )
  }

  if (params?.status) {
    filtered = filtered.filter((inv) => inv.status === params.status)
  }

  if (params?.type) {
    filtered = filtered.filter((inv) => inv.type === params.type)
  }

  const page = params?.page || 1
  const pageSize = params?.pageSize || 15
  const start = (page - 1) * pageSize
  const end = start + pageSize

  return {
    data: filtered.slice(start, end),
    total: filtered.length,
    page,
    pageSize,
    totalPages: Math.ceil(filtered.length / pageSize),
  }
}
