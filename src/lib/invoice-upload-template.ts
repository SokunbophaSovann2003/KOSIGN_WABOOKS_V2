import * as XLSX from "xlsx"
import { COUNTRIES } from "@/lib/contacts-upload-template"

/**
 * Builds the "Download Form" workbook for Sales > Invoice > Upload with Excel.
 *
 * Mirrors the legacy WABOOKS template (`WABOOKS_Invoice_SAMPLE_EN.xlsx`):
 *  - Sheet "Invoice": the fill-in sheet — a single header row (19 columns)
 *    followed by blank rows.
 *  - Sheet "Guide": header + worked examples. One invoice spans multiple rows:
 *    the header fields (Issue Date / Invoice No. / Contacts …) appear only on
 *    the first row; following rows carry just additional line items.
 *  - Sheet "Note": reference lists — country codes, Invoice Type (T/C),
 *    Date Format, Amount note, and Tax Type codes (1–8).
 *
 * The importer in the upload page reads the "Invoice" sheet positionally from
 * row 2 (index 1) onward and groups rows into invoices, so this header layout
 * and the parser must stay in sync.
 */

/** 19-column header — verbatim from the legacy "Invoice" sheet (incl. its typo). */
const HEADER = [
  "Issue Date", "Invocie No.", "Invoice Type", "Contacts", "Tax ID",
  "Currency", "Due Date", "Purpose/Account", "Project/Site", "Note",
  "Item", "Specification", "Quantity", "Unit", "Unit Price",
  "Discount", "Amount", "Tax Type", "Remarks",
]

/** Column widths shared by the Invoice / Guide sheets. */
const COL_WIDTHS = [
  { wch: 12 }, { wch: 12 }, { wch: 11 }, { wch: 22 }, { wch: 16 },
  { wch: 9 }, { wch: 12 }, { wch: 14 }, { wch: 12 }, { wch: 28 },
  { wch: 16 }, { wch: 14 }, { wch: 9 }, { wch: 8 }, { wch: 11 },
  { wch: 9 }, { wch: 11 }, { wch: 9 }, { wch: 16 },
]

/** The fill-in sheet: header + blank rows for data entry. */
function buildInvoiceSheet(): XLSX.WorkSheet {
  const rows: (string | number)[][] = [HEADER]
  for (let i = 0; i < 500; i++) rows.push(new Array(HEADER.length).fill(""))
  const ws = XLSX.utils.aoa_to_sheet(rows)
  ws["!cols"] = COL_WIDTHS
  return ws
}

/** The example sheet — multi-line invoices, verbatim from the legacy template. */
function buildGuideSheet(): XLSX.WorkSheet {
  const guideHeader = [...HEADER]
  guideHeader[17] = "Tax" // Guide sheet labels this column "Tax", not "Tax Type"
  const rows: (string | number)[][] = [
    guideHeader,
    ["30-01-2020", "001", "T", "Test Trading Co., Ltd", "L0001-000000001", "USD", "28-02-2020", "", "", "Agreement on the first Quatation with Test Trading Co., Ltd", "Sever Rack", "12 Slots", 1, "", 500, 50, 500, 1, ""],
    ["", "", "", "", "", "", "", "", "", "", "HDD", "1TB", 20, "", 400, "", 8000, 1, ""],
    ["", "", "", "", "", "", "", "", "", "", "Memory", "DDR4 16G", 10, "", 80, "", 800, 1, ""],
    ["31-01-2020", "002", "C", "Enterprise Corp.", "E0021-000000009", "KHR", "01-03-2020", "", "", "The amount agreed with the Managing Director", "Monitor", "27inchs", 4, "", 200, 50, 800, 3, ""],
  ]
  const ws = XLSX.utils.aoa_to_sheet(rows)
  ws["!cols"] = COL_WIDTHS
  return ws
}

/** Tax Type code → label, as listed on the legacy Note sheet. */
const TAX_TYPES: [number, string, string, string][] = [
  // [code, label, Tax mark, Commercial mark]
  [1, "VAT 10%", "✓", ""],
  [2, "VAT 0% (VAT0)", "✓", "✓"],
  [3, "Exclusive of  VAT", "✓", ""],
  [5, "VAT state charge 10%", "✓", ""],
  [6, "VAT 10% and Exclusive of VAT", "✓", ""],
  [7, "VAT 10% and VAT 0%", "✓", ""],
  [8, "VAT Withholding by National Treasury", "✓", ""],
]

/** Builds the "Note" sheet: country list + Invoice Type / Date / Tax Type refs. */
function buildNoteSheet(): XLSX.WorkSheet {
  const rows: (string | number)[][] = []
  const set = (r: number, c: number, v: string | number) => {
    if (!rows[r]) rows[r] = []
    rows[r][c] = v
  }

  // Column A/B: country code + name.
  set(0, 0, "List of Country code")
  COUNTRIES.forEach(([code, name], i) => {
    set(i + 1, 0, code)
    set(i + 1, 1, name)
  })

  // Column E/F (index 4/5): Invoice Type, Date Format, Amount.
  set(0, 4, "Invoice Type")
  set(1, 4, "T"); set(1, 5, "Tax Invoice")
  set(2, 4, "C"); set(2, 5, "Commercical Invoice")
  set(5, 4, "Date Format")
  set(6, 4, "DD-MM-YYYY")
  set(9, 4, "Amount")
  set(10, 4, "All amount will be round")

  // Column H/I (index 7/8): Type of Purchases/Service code + label.
  // Column J/K (index 9/10): "Type" — Tax / Commercial applicability marks.
  set(0, 7, "Type of Purchases/Service")
  set(0, 9, "Type")
  set(1, 9, "Tax"); set(1, 10, "Commercial")
  TAX_TYPES.forEach(([code, label, taxMark, commMark], i) => {
    const r = i + 2
    set(r, 7, code)
    set(r, 8, label)
    set(r, 9, taxMark)
    set(r, 10, commMark)
  })

  const ws = XLSX.utils.aoa_to_sheet(rows)
  ws["!merges"] = [
    { s: { c: 0, r: 0 }, e: { c: 1, r: 0 } }, // "List of Country code" A:B
    { s: { c: 4, r: 0 }, e: { c: 5, r: 0 } }, // "Invoice Type"
    { s: { c: 7, r: 0 }, e: { c: 8, r: 0 } }, // "Type of Purchases/Service"
    { s: { c: 9, r: 0 }, e: { c: 10, r: 0 } }, // "Type"
    { s: { c: 4, r: 5 }, e: { c: 5, r: 5 } }, // "Date Format"
    { s: { c: 4, r: 6 }, e: { c: 5, r: 6 } }, // "DD-MM-YYYY"
    { s: { c: 4, r: 9 }, e: { c: 5, r: 9 } }, // "Amount"
    { s: { c: 4, r: 10 }, e: { c: 5, r: 10 } }, // "All amount will be round"
  ]
  ws["!cols"] = [
    { wch: 10 }, { wch: 26 }, { wch: 3 }, { wch: 3 }, { wch: 12 },
    { wch: 14 }, { wch: 3 }, { wch: 8 }, { wch: 30 }, { wch: 8 }, { wch: 10 },
  ]
  return ws
}

/** Generates and triggers download of the Invoice upload form workbook. */
export function downloadInvoiceForm() {
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, buildInvoiceSheet(), "Invoice")
  XLSX.utils.book_append_sheet(wb, buildGuideSheet(), "Guide")
  XLSX.utils.book_append_sheet(wb, buildNoteSheet(), "Note")
  XLSX.writeFile(wb, "WABOOKS_Invoice_SAMPLE_EN.xlsx")
}

/** Maps a Tax Type code (1–8) or label to a VAT rate used for amount math. */
export function taxTypeToRate(raw: string): number {
  const t = (raw || "").trim()
  const code = Number(t)
  if (!isNaN(code) && code > 0) {
    // Codes that include "VAT 10%" levy 10%; 0%/exclusive levy nothing.
    return [1, 5, 6, 7, 8].includes(code) ? 0.1 : 0
  }
  const lower = t.toLowerCase()
  if (lower.includes("10")) return 0.1
  return 0
}

/** Maps a Tax Type code (1–8) to its human label (for stored line items). */
export function taxTypeLabel(raw: string): string {
  const code = Number((raw || "").trim())
  const found = TAX_TYPES.find(([c]) => c === code)
  return found ? found[1] : (raw || "").trim()
}
