import * as XLSX from "xlsx"

/**
 * Builds the "Download Form" workbook for Contacts > Upload with Excel.
 *
 * Mirrors the legacy WABOOKS template (`WABOOKS_TRCO_SAMPLE_EN.xlsx`):
 *  - Sheet "Contacts": a two-row merged header (Address & Employee Info are
 *    grouped over sub-columns) followed by one illustrative sample row.
 *  - Sheet "Note": reference lists (country calling codes, currency,
 *    type-of-supplier codes, Tax ID / TEL / Email guidance, PIC of Billing).
 *
 * The importer in the upload page reads data positionally from row 3 onward,
 * so this header layout and the parser must stay in sync.
 */

/** Country calling codes / names — verbatim from the legacy Note sheet. */
export const COUNTRIES: [number, string][] = [
  [93, "Afghanistan"], [355, "Albania"], [213, "Algeria"], [376, "Andorra"], [244, "Angola"],
  [54, "Argentina"], [374, "Armenia"], [61, "Australia"], [43, "Austria"], [994, "Azerbaijan"],
  [1242, "Bahamas"], [973, "Bahrain"], [880, "Bangladesh"], [1246, "Barbados"], [375, "Belarus"],
  [32, "Belgium"], [501, "Belize"], [229, "Benin"], [975, "Bhutan"], [591, "Bolivia"],
  [387, "Bosnia-Herzegovina"], [267, "Botswana"], [55, "Brazil"], [1284, "Britain or England"],
  [673, "Brunei"], [359, "Bulgaria"], [226, "Burkina​ or Burkina Faso"],
  [95, "Burma (official name Myanmar)"], [257, "Burundi"], [855, "Cambodian"], [237, "Cameroon"],
  [1, "Canada"], [238, "Cape Verde Islands"], [235, "Chad"], [56, "Chile"], [86, "Chinese"],
  [57, "Colombia"], [242, "Congo"], [506, "Costa Rica"], [385, "Croatia"], [53, "Cuba"],
  [357, "Cyprus"], [420, "Czech Republic"], [45, "Denmark"], [253, "Djibouti"], [1767, "Dominica"],
  [1809, "Dominican Republic"], [593, "Ecuador"], [20, "Egypt"], [503, "El Salvador"],
  [291, "Eritrea"], [372, "Estonia"], [251, "Ethiopia"], [679, "Fiji"], [358, "Finland"],
  [33, "France"], [241, "Gabon"], [220, "Gambia, the"], [995, "Georgia"], [49, "Germany"],
  [233, "Ghana"], [30, "Greece"], [1473, "Grenada"], [502, "Guatemala"], [224, "Guinea"],
  [592, "Guyana"], [509, "Haiti"], [31, "Holland or Netherlands"], [504, "Honduras"],
  [36, "Hungary"], [354, "Iceland"], [91, "India"], [62, "Indonesia"], [98, "Iran"], [964, "Iraq"],
  [353, "Ireland"], [39, "Italy"], [1876, "Jamaica"], [81, "Japanese"], [962, "Jordan"],
  [7, "Kazakhstan"], [254, "Kenya"], [965, "Kuwait"], [856, "Laos"], [371, "Latvia"],
  [961, "Lebanon"], [231, "Liberia"], [218, "Libya"], [423, "Liechtenstein"], [370, "Lithuania"],
  [352, "Luxembourg"], [389, "Macedonia"], [261, "Madagascar"], [265, "Malawi"], [60, "Malaysian"],
  [960, "Maldives"], [223, "Mali"], [356, "Malta"], [222, "Mauritania"], [230, "Mauritius"],
  [52, "Mexico"], [373, "Moldova"], [377, "Monaco"], [976, "Mongolia"], [382, "Montenegro"],
  [212, "Morocco"], [258, "Mozambique"], [264, "Namibia"], [977, "Nepal"], [64, "New Zealand"],
  [505, "Nicaragua"], [227, "Niger"], [234, "Nigeria"], [850, "North Korea"], [47, "Norway"],
  [968, "Oman"], [92, "Pakistani"], [507, "Panama"], [675, "Papua New Guinea"], [595, "Paraguay"],
  [51, "Peru"], [63, "the Philippines"], [48, "Poland"], [351, "Portugal"], [974, "Qatar"],
  [40, "Romania"], [7, "Russia"], [250, "Rwanda"], [966, "Saudi Arabia"], [44, "Scotland"],
  [221, "Senegal"], [381, "Serbia​ or Yugoslavia"], [248, "Seychelles"], [232, "Sierra Leone"],
  [65, "Singaporean"], [421, "Slovakia"], [386, "Slovenia"], [677, "Solomon Islands"],
  [252, "Somalia"], [27, "South Africa"], [82, "South Korea"], [34, "Spain"], [94, "Sri Lanka"],
  [249, "Sudan"], [597, "Suriname"], [268, "Swaziland"], [46, "Sweden"], [41, "Switzerland"],
  [963, "Syria"], [886, "Taiwan"], [992, "Tajikistan"], [255, "Tanzania"], [66, "Thai"],
  [228, "Togo"], [1868, "Trinidad"], [868, "Tobago"], [216, "Tunisia"], [90, "Turkey"],
  [993, "Turkmenistan"], [688, "Tuvalu"], [256, "Uganda"], [380, "Ukraine"],
  [971, "United Arab Emirates (UAE)"], [44, "United Kingdom (UK)"], [1, "United States of America (USA)"],
  [598, "Uruguay"], [998, "Uzbekistan"], [678, "Vanuatu"], [379, "Vatican City"], [58, "Venezuela"],
  [84, "Veitnamese"], [44, "Wales"], [685, "Western Samoa"], [967, "Yemen"], [243, "Zaire"],
  [263, "Zambia​ or Zimbabwe"], [1684, "American Samoa"], [1264, "Anguilla"], [672, "Antarctica"],
  [1268, "Antigua and Barbuda"], [297, "Aruba"], [1441, "Bermuda"], [972, "Israel"],
]

/** Builds the "Contacts" sheet: two-row merged header + one sample row. */
function buildContactsSheet(): XLSX.WorkSheet {
  const headerTop = [
    "Company Name *", "Company Name (ENG) *", "Display Name *", "Type of Supplier *", "Tax ID *",
    "Representative", "Representative (ENG) ", "TEL", "Email",
    "Address", "", "", "", "Category", "Currency *", "Memo",
    "Employee Info", "", "", "", "",
  ]
  const headerSub = [
    "", "", "", "", "", "", "", "", "",
    "Address 1 *", "Address 2", "City/State *", "Country *", "", "", "",
    "Name", "Phone", "Email", "Remarks", "PIC of Billing",
  ]
  const sample = [
    "ក្រុមហ៊ុន​ អរ ជី ប៊ី", // ក្រុមហ៊ុន​ អរ ជី ប៊ី
    "RGB Company", "", 1, "E000-000000001",
    "ហុង​ គីលដុង", "Hong Gildong", // ហុង​ គីលដុង
    "+855 238956206", "hogn@wabooks.com.kh",
    "address1", "Address 2", "Phnom Penh", "Cambodia",
    "Expense, Sales", "USD", "memo",
    "Hong  Gildong", "+855 238956206", "honggildong@wabooks.com.kh", "remarks", "N",
  ]

  const ws = XLSX.utils.aoa_to_sheet([headerTop, headerSub, sample])

  // Merge grouped headers — vertical for single columns, horizontal for groups.
  ws["!merges"] = [
    // single-column headers spanning both header rows
    ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 13, 14, 15].map((c) => ({ s: { c, r: 0 }, e: { c, r: 1 } })),
    { s: { c: 9, r: 0 }, e: { c: 12, r: 0 } }, // Address group
    { s: { c: 16, r: 0 }, e: { c: 20, r: 0 } }, // Employee Info group
  ]

  ws["!cols"] = [
    { wch: 20 }, { wch: 22 }, { wch: 16 }, { wch: 16 }, { wch: 16 },
    { wch: 16 }, { wch: 18 }, { wch: 16 }, { wch: 24 },
    { wch: 16 }, { wch: 14 }, { wch: 14 }, { wch: 14 },
    { wch: 16 }, { wch: 10 }, { wch: 14 },
    { wch: 16 }, { wch: 16 }, { wch: 24 }, { wch: 14 }, { wch: 14 },
  ]

  return ws
}

/**
 * Builds the "Note" sheet: reference lists, matching the legacy template's exact
 * column positions. Layout (row index 1 = the header row):
 *   A/B  Country code + name (full list, rows 3+)   — header "Country" merged A:B
 *   C    spacer
 *   D    Currency (USD/KHR) and, lower down, PIC of Billing (Y/N)
 *   E    spacer
 *   F/G  Type of Supplier code (1/2/3) + label      — header "Type of Supplier" merged F:G
 *   H    Tax ID Value      I  Tax ID      J  TEL      K  Email
 */
function buildNoteSheet(): XLSX.WorkSheet {
  const rows: (string | number)[][] = []
  const set = (r: number, c: number, v: string | number) => {
    if (!rows[r]) rows[r] = []
    rows[r][c] = v
  }

  // Header row (index 1). Columns C/E are spacers; B & G stay blank (merged).
  set(1, 0, "Country")
  set(1, 3, "Curency ")
  set(1, 5, "Type of Supplier")
  set(1, 7, "Tax ID Value")
  set(1, 8, "Tax ID")
  set(1, 9, "TEL")
  set(1, 10, "Email")

  // Currency values (col D)
  set(2, 3, "USD")
  set(3, 3, "KHR")

  // Type of Supplier code (col F) + label (col G), Tax ID guidance (col H),
  // and the staggered "Required" markers across Tax ID / TEL / Email (I/J/K).
  set(2, 5, 1); set(2, 6, "Taxable Person"); set(2, 7, "E/K/L000-000000000 if in Cambodia"); set(2, 8, "Required")
  set(3, 5, 2); set(3, 6, "Non-Taxable Person"); set(3, 7, "National ID"); set(3, 8, "Required"); set(3, 9, "Required")
  set(4, 5, 3); set(4, 6, "Overseas Company"); set(4, 7, "Foreigner ID"); set(4, 8, "Required"); set(4, 9, "Required"); set(4, 10, "Required")

  // PIC of Billing block (col D, rows 8-10)
  set(7, 3, "PIC of Billing")
  set(8, 3, "Y")
  set(9, 3, "N")

  // Country list — code in col A, name in col B, from row index 2 downward.
  COUNTRIES.forEach(([code, name], i) => {
    set(i + 2, 0, code)
    set(i + 2, 1, name)
  })

  const ws = XLSX.utils.aoa_to_sheet(rows)
  ws["!merges"] = [
    { s: { c: 0, r: 1 }, e: { c: 1, r: 1 } }, // "Country" spans A:B
    { s: { c: 5, r: 1 }, e: { c: 6, r: 1 } }, // "Type of Supplier" spans F:G
  ]
  ws["!cols"] = [
    { wch: 8 }, { wch: 28 }, { wch: 4 }, { wch: 12 }, { wch: 4 },
    { wch: 8 }, { wch: 18 }, { wch: 30 }, { wch: 12 }, { wch: 10 }, { wch: 10 },
  ]
  return ws
}

/** Generates and triggers download of the Contacts upload form workbook. */
export function downloadContactsForm() {
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, buildContactsSheet(), "Contacts")
  XLSX.utils.book_append_sheet(wb, buildNoteSheet(), "Note")
  XLSX.writeFile(wb, "WABOOKS_TRCO_SAMPLE_EN.xlsx")
}
