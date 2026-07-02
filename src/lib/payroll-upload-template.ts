import * as XLSX from "xlsx"

/**
 * Builds the "Download Form" workbook for Settings > Payroll > Upload with Excel.
 *
 * Reproduces the canonical legacy WABOOKS payroll template
 * (`WABOOKS_Sample_Payroll_upload_EN.xlsx`) exactly:
 *  - Sheet "PAYROLL": a "Payroll" title banner (rows 1-2), a blank spacer (row 3),
 *    a two-row grouped header (rows 4-5), then one illustrative sample row (row 6).
 *  - Sheet "NOTE": reference value lists — Nationalities (col A), Positions +
 *    Date Format (col C), Employee Type + Status (col E), Gender + Married (col G).
 *
 * The importer reads data positionally from row 6 (index 5) onward, so this header
 * layout (23 columns) and the upload-page parser (COLUMNS) must stay in sync.
 */

/** Nationalities reference list — verbatim from the legacy NOTE sheet (183 entries). */
const NATIONALITIES = [
  "Afghan", "An Albanian", "Algerian", "Andorran", "Angolan", "Argentine", "Armenian",
  "Australian", "Austrian", "Azerbaijani", "Bahamian", "Bahraini", "Bangladeshi",
  "Barbadian", "Belarusian", "Belgian", "Belizean", "Beninese", "Bhutanese", "Bolivian",
  "Bosnian", "Botswanan", "Brazilian", "British", "Bruneian", "Bulgarian", "Burkinan",
  "Burmese", "Burundian", "Cambodian", "Cameroonian", "Canadian", "Caribbean", "Chadian",
  "Chilean", "Chinese", "Colombian", "Congolese", "Kosarika", "Croatian", "Cuban",
  "Cypriot", "Czech", "Danish", "Djiboutin", "Dominican", "Ecuadorean", "Egyptian",
  "Salvadorean", "Eritrean", "Estonian", "Ethiopian", "Fijian", "Finnish", "French",
  "Gabonese", "Gambian", "Georgian", "German", "Ghanaian", "Greek", "Grenadian",
  "Guatemalan", "Guinean", "Guyanese", "Haitian", "Dutch", "Honduran", "Hungarian",
  "Icelandic", "Indian", "Indonesian", "Iranian", "Iraqi", "Irish", "Italian", "Jamaican",
  "Japanese", "Jordanian", "Kazakh", "Kenyan", "Kuwaiti", "Lao", "Latvian", "Lebanese",
  "Liberian", "Libyan", "Liechtenstein citizen", "Lithuanian", "Luxembourger", "Macedonian",
  "Malagasy", "Malawian", "Malaysian", "Maldivian", "Malian", "Maltese", "Mauritanian",
  "Mauritian", "Mexican", "Moldovan", "Monaco", "Mongolian", "Montenegrin", "Moroccan",
  "Mozambican", "Burmese", "Namibian", "Nepalese", "Dutch", "New Zealander", "Nicaraguan",
  "Nigerian", "North Korean", "Norwegian", "Omani", "Pakistani", "Panamanian",
  "Papua New Guinean", "Paraguayan", "Peruvian", "Filipino", "Polish", "Portuguese",
  "Qatari", "Romanian", "Russian", "Rwandan", "Saudi Arabian", "Scottish", "Senegalese",
  "Serbian", "Ceylon", "Sierra Leonean", "Singaporean", "Slovak", "Slovenian",
  "Solomon Islander", "Somali", "South African", "South Korean", "Spanish", "Sri Lankan",
  "Sudanese", "Surinamese", "Swazi", "Swedish", "Swiss", "Syrian", "Chinese (Taiwanese)",
  "Tajik", "Tanzanian", "Thai", "Togolese", "Trinidadian", "Tobian", "Tunisian", "Turkish",
  "Turkmen", "Tuyvan", "Ugandan", "Ukrainian", "Emirati", "British (United Kingdom)",
  "American", "Uruguayan", "Uzbek", "Vanuatu", "Vincentian", "Venezuelan", "Vietnamese",
  "Welsh", "Western Saman", "Yemeni", "Yugoslavia", "Zaren", "Zambian", "Zimbabwean",
  "Israeli", "Saint Kitts and Nevis", "Burkinan", "East Timorese", "Hong Konger",
]

const POSITIONS = [
  "Director", "Deputy Director", "General Manager", "Manager", "Deputy Manager",
  "Supervisor", "Officer", "Assistant", "Others",
]

/** Builds the "PAYROLL" sheet: title banner + blank spacer + two-row grouped header + sample row. */
function buildPayrollSheet(): XLSX.WorkSheet {
  // Row 0-1 — "Payroll" title banner (merged across all 23 columns).
  const title = ["Payroll"]
  const titleSpacer: string[] = []
  // Row 2 — blank spacer row.
  const blank: string[] = []
  // Row 3 — top header (group labels). Asterisk marks required groups.
  const headerTop = [
    "Full Name (KH) *", "", "Full Name (EN) *", "", "Employee No *",
    "Legal ID *", "", "Gender *", "Date of Birth *", "Nationality",
    "Department", "Position (Internal) *", "Entry Date *", "Status *", "Citizen *",
    "Employee Type *", "Married *", "Dependent Child", "Position *", "Account ",
    "", "Mobile No *", "Email *",
  ]
  // Row 4 — sub header (the leaf columns under each group).
  const headerSub = [
    "Family Name", "Given Name", "Family Name", "Given Name", "",
    "National ID", "Passport", "", "", "",
    "", "", "", "", "",
    "", "", "", "", "Bank",
    "Account No.", "", "",
  ]
  // Row 5 — one illustrative sample row.
  const sample = [
    "ជា", "រ័ត្នម៉ូនីតា", "Chea", "Ratmonita", "K000627",
    "1022002002001", "", "Female", "20-04-1979", "Cambodian",
    "WABOOKS", "SWII", "01-06-2019", "Active", "Cambodian",
    "Resident", "No", "0", "Officer", "ABA",
    "000707070", "+85587322202", "chea.monita22@gmail.com",
  ]

  const ws = XLSX.utils.aoa_to_sheet([title, titleSpacer, blank, headerTop, headerSub, sample])

  ws["!merges"] = [
    { s: { c: 0, r: 0 }, e: { c: 22, r: 1 } },  // "Payroll" title banner (rows 0-1)
    { s: { c: 0, r: 3 }, e: { c: 1, r: 3 } },   // Full Name (KH)
    { s: { c: 2, r: 3 }, e: { c: 3, r: 3 } },   // Full Name (EN)
    { s: { c: 5, r: 3 }, e: { c: 6, r: 3 } },   // Legal ID
    { s: { c: 19, r: 3 }, e: { c: 20, r: 3 } }, // Account group (Bank + Account No.)
    // single-column headers spanning both header rows (vertical merges)
    ...[4, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 21, 22].map((c) => ({
      s: { c, r: 3 },
      e: { c, r: 4 },
    })),
  ]

  ws["!cols"] = [
    20.22, 19.67, 19.22, 17.78, 16.22, 20.56, 22.44, 20.11, 19.22, 14.44, 15.67, 22.33,
    26.56, 26.56, 26.56, 23, 22.22, 23, 18.33, 24.11, 42, 43.44, 33.22,
  ].map((wch) => ({ wch }))

  return ws
}

/** Builds the "NOTE" sheet: reference value lists at the legacy column positions. */
function buildNoteSheet(): XLSX.WorkSheet {
  const rows: (string | number)[][] = []
  const set = (r: number, c: number, v: string | number) => {
    if (!rows[r]) rows[r] = []
    rows[r][c] = v
  }

  // Col A — Nationalities (header + 183 entries).
  set(0, 0, "NATIONALITIES")
  NATIONALITIES.forEach((n, i) => set(i + 1, 0, n))

  // Col C — Positions, then Date Format.
  set(0, 2, "POSITIONS")
  POSITIONS.forEach((p, i) => set(i + 1, 2, p))
  set(14, 2, "Date  Format")
  set(15, 2, "DD-MM-YYYY")

  // Col E — Employee Type, then Status.
  set(0, 4, "Employee Type")
  set(1, 4, "Resident")
  set(2, 4, "Non-Resident")
  set(6, 4, "Status")
  set(7, 4, "Active")
  set(8, 4, "Inactive")

  // Col G — Gender, then Married.
  set(0, 6, "Gender")
  set(1, 6, "Male")
  set(2, 6, "Female")
  set(6, 6, "Married")
  set(7, 6, "Yes")
  set(8, 6, "No")

  const ws = XLSX.utils.aoa_to_sheet(rows)
  ws["!cols"] = [
    { wch: 24 }, { wch: 3 }, { wch: 18 }, { wch: 3 }, { wch: 16 }, { wch: 3 }, { wch: 12 },
  ]
  return ws
}

/** Generates and triggers download of the Payroll upload form workbook. */
export function downloadPayrollForm() {
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, buildPayrollSheet(), "PAYROLL")
  XLSX.utils.book_append_sheet(wb, buildNoteSheet(), "NOTE")
  XLSX.writeFile(wb, "WABOOKS_Sample_Payroll_upload_EN.xlsx")
}
