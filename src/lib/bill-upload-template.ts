import * as XLSX from "xlsx"

/**
 * Builds the "Download Form" workbook for Purchases > Bill > Upload with Excel.
 *
 * Mirrors the legacy WABOOKS template (`WABOOKS_Bill_SAMPLE_EN.xlsx`):
 *  - Sheet "Bill Bulk registration": the fill-in sheet — a 17-column header,
 *    one illustrative sample row, then blank rows.
 *  - Sheet "Input Guide": header + worked examples. One bill spans multiple
 *    rows: the header fields (Issue Date / Bill No. / Contacts …) appear only
 *    on the first row; following rows carry just additional line items.
 *  - Sheet "Note": reference lists — Date Format, Amount note, and Tax Type
 *    codes (1–6). Bills carry no country list and no Tax/Commercial "Type" marks.
 *
 * The importer in the upload page reads the "Bill Bulk registration" sheet
 * positionally from row 2 (index 1) onward and groups rows into bills, so this
 * header layout and the parser must stay in sync.
 */

/** Sheet name of the fill-in sheet — kept in sync with the importer. */
export const BILL_SHEET_NAME = "Bill Bulk registration"

/** 17-column header for the registration sheet (col 3 = "Contacts"). */
const HEADER = [
  "Issue Date", "Bill No.", "Contacts", "Tax ID", "Currency",
  "Due Date", "Purpose/Account", "Project/Site", "Note",
  "Item", "Specification", "Quantity", "Unit", "Unit Price",
  "Amount", "Tax Type", "Remarks",
]

/** Column widths shared by the registration / guide sheets. */
const COL_WIDTHS = [
  { wch: 12 }, { wch: 12 }, { wch: 22 }, { wch: 16 }, { wch: 9 },
  { wch: 12 }, { wch: 14 }, { wch: 12 }, { wch: 40 },
  { wch: 14 }, { wch: 14 }, { wch: 9 }, { wch: 8 }, { wch: 11 },
  { wch: 11 }, { wch: 9 }, { wch: 16 },
]

/** Tax Type code → label, as listed on the legacy Bill Note sheet (codes 1–6). */
export const BILL_TAX_TYPES: [number, string][] = [
  [1, "VAT 10%"],
  [2, "VAT 0% (VAT0)"],
  [3, "Exclusive of VAT"],
  [4, "Non Creditable"],
  [5, "VAT state charge 10%"],
  [6, "VAT 10% and Exclusive of VAT"],
]

/** The fill-in sheet: header + one sample row + blank rows for data entry. */
function buildRegistrationSheet(): XLSX.WorkSheet {
  const rows: (string | number)[][] = [
    HEADER,
    ["31-01-2020", "002", "Enterprise Corp.", "E0021-000000009", "KHR", "01-03-2020", "", "", "The amount agreed with the Managing Director", "Monitor", "27inchs", 4, "Inch", 200, 800, 1, ""],
  ]
  for (let i = 0; i < 15; i++) rows.push(new Array(HEADER.length).fill(""))
  const ws = XLSX.utils.aoa_to_sheet(rows)
  ws["!cols"] = COL_WIDTHS
  return ws
}

/** The example sheet — multi-line bills, verbatim from the legacy template. */
function buildGuideSheet(): XLSX.WorkSheet {
  const guideHeader = [...HEADER]
  guideHeader[6] = "Purpose" // Guide sheet labels this column "Purpose"
  const rows: (string | number)[][] = [
    guideHeader,
    ["30-01-2020", "001", "Test Trading Co., Ltd", "L0001-000000001", "USD", "28-02-2020", "", "", "Agreement on the first Quatation with Test Trading Co., Ltd", "Sever Rack", "12 Slots", 1, "", 500, 500, 1, ""],
    ["", "", "", "", "", "", "", "", "", "HDD", "1TB", 20, "", 400, 8000, 1, ""],
    ["", "", "", "", "", "", "", "", "", "Memory", "DDR4 16G", 10, "", 80, 800, 1, ""],
    ["31-01-2020", "002", "Enterprise Corp.", "E0021-000000009", "KHR", "01-03-2020", "", "", "The amount agreed with the Managing Director", "Monitor", "27inchs", 4, "Inch", 200, 800, 1, ""],
  ]
  const ws = XLSX.utils.aoa_to_sheet(rows)
  ws["!cols"] = COL_WIDTHS
  return ws
}

/** Builds the "Note" sheet: Date Format / Amount / Tax Type references. */
function buildNoteSheet(): XLSX.WorkSheet {
  const rows: (string | number)[][] = []
  const set = (r: number, c: number, v: string | number) => {
    if (!rows[r]) rows[r] = []
    rows[r][c] = v
  }

  // Column B/C (index 1): Date Format + Amount blocks.
  set(0, 1, "Date Format")
  set(1, 1, "DD-MM-YYYY")
  set(4, 1, "Amount")
  set(5, 1, "All amount will be round")

  // Column E/F (index 4/5): Type of Purchases/Service code + label.
  set(0, 4, "Type of Purchases/Service")
  BILL_TAX_TYPES.forEach(([code, label], i) => {
    set(i + 1, 4, code)
    set(i + 1, 5, label)
  })

  const ws = XLSX.utils.aoa_to_sheet(rows)
  ws["!merges"] = [
    { s: { c: 1, r: 0 }, e: { c: 2, r: 0 } }, // "Date Format" B:C
    { s: { c: 4, r: 0 }, e: { c: 5, r: 0 } }, // "Type of Purchases/Service" E:F
    { s: { c: 1, r: 4 }, e: { c: 2, r: 4 } }, // "Amount" B:C
  ]
  ws["!cols"] = [
    { wch: 3 }, { wch: 14 }, { wch: 12 }, { wch: 3 }, { wch: 8 }, { wch: 30 },
  ]
  return ws
}

/** Generates and triggers download of the Bill upload form workbook. */
export function downloadBillForm() {
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, buildRegistrationSheet(), BILL_SHEET_NAME)
  XLSX.utils.book_append_sheet(wb, buildGuideSheet(), "Input Guide")
  XLSX.utils.book_append_sheet(wb, buildNoteSheet(), "Note")
  XLSX.writeFile(wb, "WABOOKS_Bill_SAMPLE_EN.xlsx")
}

/** Maps a Bill Tax Type code (1–6) or label to a VAT rate used for amount math. */
export function billTaxTypeToRate(raw: string): number {
  const t = (raw || "").trim()
  const code = Number(t)
  if (!isNaN(code) && code > 0) {
    // Codes that levy VAT 10%; 0%/exclusive/non-creditable levy nothing.
    return [1, 5, 6].includes(code) ? 0.1 : 0
  }
  const lower = t.toLowerCase()
  if (lower.includes("10")) return 0.1
  return 0
}

/** Maps a Bill Tax Type code (1–6) to its human label (for stored line items). */
export function billTaxTypeLabel(raw: string): string {
  const code = Number((raw || "").trim())
  const found = BILL_TAX_TYPES.find(([c]) => c === code)
  return found ? found[1] : (raw || "").trim()
}
