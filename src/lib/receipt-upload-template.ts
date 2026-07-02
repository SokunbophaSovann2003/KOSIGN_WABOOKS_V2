import * as XLSX from "xlsx"

/**
 * Builds the "Download Form" workbook for Expenses > Receipts > Upload with Excel.
 *
 * Mirrors the Bill upload template concept (see `bill-upload-template.ts`)
 * adapted to the Receipt data model. Receipts are FLAT records — one amount per
 * receipt, no line items — so each spreadsheet row is one receipt (no grouping).
 * Receipts carry Withholding Tax (WHT) rather than per-line VAT.
 *
 *  - Sheet "Receipt Bulk registration": the fill-in sheet — a 12-column header,
 *    one illustrative sample row, then blank rows.
 *  - Sheet "Input Guide": header + worked examples.
 *  - Sheet "Note": reference lists — Date Format, Amount note, Withholding Tax.
 *
 * NOTE: no legacy Receipt template was provided; this layout follows the
 * Invoice/Bill conventions and can be re-aligned if the real form differs.
 *
 * The importer in the upload page reads the registration sheet positionally
 * from row 2 (index 1) onward, so this header and the parser must stay in sync.
 */

/** Sheet name of the fill-in sheet — kept in sync with the importer. */
export const RECEIPT_SHEET_NAME = "Receipt Bulk registration"

/** 12-column header for the registration sheet. */
const HEADER = [
  "Issue Date", "Receipt No.", "Contacts", "Tax ID", "Currency",
  "Amount", "Withholding Tax", "Purpose/Account", "Project/Site",
  "Payment Method", "Note", "Remarks",
]

/** Column widths shared by the registration / guide sheets. */
const COL_WIDTHS = [
  { wch: 12 }, { wch: 14 }, { wch: 24 }, { wch: 16 }, { wch: 9 },
  { wch: 12 }, { wch: 22 }, { wch: 14 }, { wch: 12 },
  { wch: 16 }, { wch: 28 }, { wch: 16 },
]

/** Withholding Tax reference labels (the percentage drives the WHT amount). */
export const WHT_TYPES: string[] = [
  "None",
  "WHT Tax on Service 15%",
  "WHT Tax on Rental 10%",
  "WHT Tax to Non-Resident 14%",
  "WHT Tax on Interest 6%",
]

/** The fill-in sheet: header + one sample row + blank rows for data entry. */
function buildRegistrationSheet(): XLSX.WorkSheet {
  const rows: (string | number)[][] = [
    HEADER,
    ["29-04-2026", "R-20260429001", "KOSIGN Cambodia Investment Co., Ltd.", "010 998 499", "USD", 60, "WHT Tax on Service 15%", "Service", "", "Cash", "Consulting", ""],
  ]
  for (let i = 0; i < 15; i++) rows.push(new Array(HEADER.length).fill(""))
  const ws = XLSX.utils.aoa_to_sheet(rows)
  ws["!cols"] = COL_WIDTHS
  return ws
}

/** The example sheet — worked receipt rows. */
function buildGuideSheet(): XLSX.WorkSheet {
  const rows: (string | number)[][] = [
    HEADER,
    ["26-03-2026", "R-20260326001", "HANAN BBQ", "K001-900000001", "USD", 60, "", "Service", "", "Cash", "Dinner with client", ""],
    ["05-12-2025", "R-20251205001", "Hab", "", "USD", 10, "", "Labor cost", "", "Cash", "Labor cost", ""],
    ["29-04-2026", "R-20260429001", "KOSIGN Cambodia Investment Co., Ltd.", "010 998 499", "USD", 60, "WHT Tax on Service 15%", "Service", "", "", "Consulting", ""],
  ]
  const ws = XLSX.utils.aoa_to_sheet(rows)
  ws["!cols"] = COL_WIDTHS
  return ws
}

/** Builds the "Note" sheet: Date Format / Amount / Withholding Tax references. */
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

  // Column E (index 4): Withholding Tax reference labels.
  set(0, 4, "Withholding Tax")
  WHT_TYPES.forEach((label, i) => set(i + 1, 4, label))

  const ws = XLSX.utils.aoa_to_sheet(rows)
  ws["!merges"] = [
    { s: { c: 1, r: 0 }, e: { c: 2, r: 0 } }, // "Date Format" B:C
    { s: { c: 1, r: 4 }, e: { c: 2, r: 4 } }, // "Amount" B:C
  ]
  ws["!cols"] = [
    { wch: 3 }, { wch: 14 }, { wch: 12 }, { wch: 3 }, { wch: 28 },
  ]
  return ws
}

/** Generates and triggers download of the Receipt upload form workbook. */
export function downloadReceiptForm() {
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, buildRegistrationSheet(), RECEIPT_SHEET_NAME)
  XLSX.utils.book_append_sheet(wb, buildGuideSheet(), "Input Guide")
  XLSX.utils.book_append_sheet(wb, buildNoteSheet(), "Note")
  XLSX.writeFile(wb, "WABOOKS_Receipt_SAMPLE_EN.xlsx")
}

/** Parses a withholding-tax percentage from a label like "WHT Tax on Service 15%" → 0.15. */
export function whtRate(raw: string): number {
  const m = (raw || "").match(/(\d+(?:\.\d+)?)\s*%/)
  return m ? Number(m[1]) / 100 : 0
}
