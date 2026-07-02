import * as XLSX from "xlsx"
import { toast } from "@/lib/ui/app-toast"
import type { EFilingType } from "@/lib/mockData/reports/eFiling.mock"

const TEMPLATE_MAP: Record<EFilingType, { templateUrl: string; mainSheet: string; filePrefix: string }> = {
  Sales: { templateUrl: "/templates/efiling/Sales_template.xlsx", mainSheet: "SALE", filePrefix: "Sales" },
  Purchases: { templateUrl: "/templates/efiling/Purchases_template.xlsx", mainSheet: "PURCHASE", filePrefix: "Purchases" },
  Salary: { templateUrl: "/templates/efiling/Salary_template.xlsx", mainSheet: "SALARY", filePrefix: "Salary" },
  WithHolding: { templateUrl: "/templates/efiling/Withholding_template.xlsx", mainSheet: "WITHHOLDING", filePrefix: "Withholding" },
}

export async function downloadEFilingTemplate(type: EFilingType, period: string): Promise<void> {
  const config = TEMPLATE_MAP[type]
  if (!config) {
    toast.error(`Unknown E-Filing type: ${type}`)
    return
  }

  const [year, month] = period.split("-")
  if (!year || !month) {
    toast.error(`Invalid period: ${period}`)
    return
  }

  try {
    const response = await fetch(config.templateUrl)
    if (!response.ok) throw new Error(`Failed to fetch template (${response.status})`)
    const buffer = await response.arrayBuffer()

    const wb = XLSX.read(buffer, { type: "array", cellStyles: true })
    const sheet = wb.Sheets[config.mainSheet]
    if (!sheet) throw new Error(`Main sheet "${config.mainSheet}" not found in template`)

    if (sheet["E1"]) {
      sheet["E1"] = { ...sheet["E1"], v: `${month}/${year}`, w: `${month}/${year}` }
    }

    XLSX.writeFile(wb, `${config.filePrefix}_${period}.xlsx`, { cellStyles: true })
    toast.success(`Downloaded ${config.filePrefix}_${period}.xlsx`)
  } catch (err) {
    console.error("E-Filing download failed:", err)
    toast.error(err instanceof Error ? err.message : "Download failed")
  }
}
