import * as XLSX from "xlsx"
import type { Item } from "@/lib/mockData/items.mock"

export interface ParsedItemsResult {
  items: Item[]
  skipped: number
  errors: string[]
}

const TEMPLATE_HEADERS = [
  "Item Code",
  "Item Name",
  "Specifications",
  "Unit",
  "Taxation",
  "Currency",
  "Purchase Cost",
  "Sales Price",
  "Proper Stock",
  "Type",
  "Description",
] as const

const TEMPLATE_EXAMPLE: Record<(typeof TEMPLATE_HEADERS)[number], string | number> = {
  "Item Code": "EXAMPLE-001",
  "Item Name": "Example Item",
  "Specifications": "Annual",
  "Unit": "Unit",
  "Taxation": "VAT 10%",
  "Currency": "USD",
  "Purchase Cost": 80,
  "Sales Price": 100,
  "Proper Stock": 0,
  "Type": "Service",
  "Description": "Replace this row with your data",
}

export function downloadItemsTemplate(fileName = "items-template.xlsx") {
  const ws = XLSX.utils.json_to_sheet([TEMPLATE_EXAMPLE], { header: [...TEMPLATE_HEADERS] })
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, "Items")
  XLSX.writeFile(wb, fileName)
}

const HEADER_MAP: Record<string, keyof Item> = {
  "item code": "code",
  "code": "code",
  "item name": "name",
  "name": "name",
  "specifications": "specification",
  "specification": "specification",
  "unit": "uom",
  "uom": "uom",
  "taxation": "taxation",
  "currency": "currency",
  "purchase cost": "purchaseCost",
  "purchasecost": "purchaseCost",
  "sales price": "salesPrice",
  "salesprice": "salesPrice",
  "proper stock": "properStock",
  "properstock": "properStock",
  "type": "type",
  "description": "description",
}

function toNumber(v: unknown): number {
  if (v === "" || v == null) return 0
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}

export async function parseItemsFile(file: File): Promise<ParsedItemsResult> {
  const buf = await file.arrayBuffer()
  const wb = XLSX.read(buf, { type: "array" })
  const sheetName = wb.SheetNames[0]
  if (!sheetName) return { items: [], skipped: 0, errors: ["File contains no sheets"] }
  const sheet = wb.Sheets[sheetName]
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" })

  const items: Item[] = []
  const errors: string[] = []
  let skipped = 0
  const baseId = Date.now()

  rows.forEach((raw, idx) => {
    const r: Partial<Record<keyof Item, unknown>> = {}
    for (const key of Object.keys(raw)) {
      const target = HEADER_MAP[key.trim().toLowerCase()]
      if (target) r[target] = raw[key]
    }

    const code = String(r.code ?? "").trim()
    const name = String(r.name ?? "").trim()
    const taxation = String(r.taxation ?? "").trim()
    const rowNo = idx + 2

    if (!code || !name || !taxation) {
      skipped++
      errors.push(`Row ${rowNo}: missing required field (Item Code / Item Name / Taxation)`)
      return
    }

    const currencyRaw = String(r.currency ?? "USD").trim().toUpperCase()
    if (currencyRaw !== "USD" && currencyRaw !== "KHR") {
      skipped++
      errors.push(`Row ${rowNo}: invalid Currency "${r.currency}" (expected USD or KHR)`)
      return
    }

    const typeRaw = String(r.type ?? "Service").trim()
    const type: Item["type"] = typeRaw.toLowerCase() === "product" ? "Product" : "Service"

    const salesPrice = toNumber(r.salesPrice)
    const purchaseCost = toNumber(r.purchaseCost)

    items.push({
      id: `i${baseId}-${idx}`,
      code,
      name,
      specification: String(r.specification ?? "").trim(),
      uom: String(r.uom ?? "").trim(),
      unitPrice: salesPrice || purchaseCost,
      currency: currencyRaw,
      type,
      description: String(r.description ?? "").trim(),
      taxation,
      purchaseCost,
      salesPrice,
      properStock: toNumber(r.properStock),
    })
  })

  return { items, skipped, errors }
}
