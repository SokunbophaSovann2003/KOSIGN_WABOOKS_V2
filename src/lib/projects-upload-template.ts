import * as XLSX from "xlsx"
import { COUNTRIES } from "./employees-upload-template"

/**
 * Builds the "Download Form" workbook for Settings > Project/Site > Upload with Excel.
 *
 * Mirrors the legacy WABOOKS template (`WABOOKS_PROJECT_SITE_SAMPLE_EN.xls`):
 *  - Sheet "Project & Site": a "Project/Site Management" title banner (rows 1-2),
 *    a two-row header where Address is grouped over its sub-columns (rows 3-4),
 *    then one illustrative sample row (row 5).
 *  - Sheet "Note": the Country reference list (calling code + name).
 *
 * The importer in the upload page reads data positionally from row 5 (index 4)
 * onward, so this header layout and the parser must stay in sync.
 *
 * Legacy conventions preserved: required fields marked with " *", Status as
 * "Y"/"N", and dates in DD-MM-YYYY.
 */

/** Builds the "Project & Site" sheet: title banner + two-row grouped header + sample row. */
function buildProjectSheet(): XLSX.WorkSheet {
  // Row 0 — "Project/Site Management" title banner (merged across all columns, rows 0-1).
  const title = ["Project/Site Management"]
  const titleSpacer: string[] = []
  // Row 2 — top header (group labels). Asterisk marks required fields.
  const headerTop = [
    "Code *", "Project/Site *", "Person in Charge", "Currency", "Contract(Order) Amount *",
    "Start Date", "End Date", "TEL", "FAX",
    "Address ", "", "", "",
    "Status", "Remarks",
  ]
  // Row 3 — sub header (the leaf columns under the Address group).
  const headerSub = [
    "", "", "", "", "",
    "", "", "", "",
    "Address 1 *", "Address 2", "City/State *", "Country *",
    "", "",
  ]
  // Row 4 — one illustrative sample row (verbatim from the legacy sample).
  const sample = [
    "000001", "Cambodia_2", "PIC", "KHR", 100000,
    "15-06-2021", "14-06-2022", "+855 85979428", "+855 85979428",
    "address1", "address2", "City", "Country",
    "Y", "Remarks",
  ]

  const ws = XLSX.utils.aoa_to_sheet([title, titleSpacer, headerTop, headerSub, sample])

  ws["!merges"] = [
    { s: { c: 0, r: 0 }, e: { c: 14, r: 1 } },  // "Project/Site Management" title banner
    { s: { c: 9, r: 2 }, e: { c: 12, r: 2 } },  // Address group (top header row only)
    // single-column headers spanning both header rows (vertical merges)
    ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 13, 14].map((c) => ({ s: { c, r: 2 }, e: { c, r: 3 } })),
  ]

  ws["!cols"] = [
    { wch: 16 }, { wch: 18 }, { wch: 16 }, { wch: 10 }, { wch: 22 },
    { wch: 14 }, { wch: 14 }, { wch: 16 }, { wch: 16 },
    { wch: 16 }, { wch: 16 }, { wch: 14 }, { wch: 14 },
    { wch: 10 }, { wch: 18 },
  ]

  return ws
}

/**
 * Builds the "Note" sheet: the Country reference list, matching the legacy
 * layout — a "Country" header on row 2 (index 1), then calling code (col A) +
 * name (col B) from row 3 (index 2) onward.
 */
function buildNoteSheet(): XLSX.WorkSheet {
  const rows: (string | number)[][] = [[], ["Country"]]
  COUNTRIES.forEach(([code, name]) => rows.push([code, name]))

  const ws = XLSX.utils.aoa_to_sheet(rows)
  ws["!cols"] = [{ wch: 8 }, { wch: 28 }]
  return ws
}

/** Generates and triggers download of the Project/Site upload form workbook. */
export function downloadProjectsForm() {
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, buildProjectSheet(), "Project & Site")
  XLSX.utils.book_append_sheet(wb, buildNoteSheet(), "Note")
  XLSX.writeFile(wb, "WABOOKS_PROJECT_SITE_SAMPLE_EN.xlsx")
}
