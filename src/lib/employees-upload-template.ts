import * as XLSX from "xlsx"

/**
 * Builds the "Download Form" workbook for Settings > Employees > Upload with Excel.
 *
 * Mirrors the legacy WABOOKS template (`WABOOKS_Sample_Employee_upload_EN.xls`):
 *  - Sheet "EMPLOYEE": an "Employee Information" title banner (rows 1-2),
 *    a two-row header where Full Name (KH/EN), Legal ID and Address are grouped
 *    over sub-columns (rows 3-4), then one illustrative sample row (row 5).
 *  - Sheet "NOTE": reference lists — Countries (code + name), Nationalities,
 *    Date Format, and Gender values.
 *
 * The importer in the upload page reads data positionally from row 5 (index 4)
 * onward, so this header layout and the parser must stay in sync.
 */

/** Country calling codes / names — verbatim from the legacy NOTE sheet. */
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

/** Builds the "EMPLOYEE" sheet: title banner + two-row grouped header + sample row. */
function buildEmployeeSheet(): XLSX.WorkSheet {
  // Row 0 — "Employee Information" title banner (merged across all 21 columns, rows 0-1).
  const title = ["Employee Information"]
  const titleSpacer: string[] = []
  // Row 2 — top header (group labels). Asterisk marks required groups.
  const headerTop = [
    "Full Name (KH) *", "", "Full Name (EN) *", "", "Employee No.",
    "Legal ID *", "", "Gender *", "Birth of Date *", "Nationality *",
    "Position (Internal)", "Office No.", "Mobile No. *", "Emergency No.", "Email *",
    "Entry Date", "Leave Date", "Address", "", "", "",
  ]
  // Row 3 — sub header (the leaf columns under each group).
  const headerSub = [
    "Family Name (KH)", "Given Name (KH)", "Family Name (EN)", "Given Name (EN)", "",
    "National ID", "Passport", "", "", "",
    "", "", "", "", "",
    "", "", "Address 1", "Address 2", "City/State", "Country",
  ]
  // Row 4 — one illustrative sample row.
  const sample = [
    "ជា", "រ័ត្នម៉ូនីតា", "Chea", "Rotmonita", "008",
    "0108553035(01)", "", "Male", "01-04-1979", "Cambodian",
    "SWII", "+855 89808080", "+855 89808080", "+855 10656168", "chea.monita22@gmail.com",
    "01-01-2014", "01-01-2015", "add1", "add2", "Phnom Penh", "Cambodian",
  ]

  const ws = XLSX.utils.aoa_to_sheet([title, titleSpacer, headerTop, headerSub, sample])

  ws["!merges"] = [
    { s: { c: 0, r: 0 }, e: { c: 20, r: 1 } },  // "Employee Information" title banner
    { s: { c: 0, r: 2 }, e: { c: 1, r: 2 } },   // Full Name (KH)
    { s: { c: 2, r: 2 }, e: { c: 3, r: 2 } },   // Full Name (EN)
    { s: { c: 5, r: 2 }, e: { c: 6, r: 2 } },   // Legal ID
    { s: { c: 17, r: 2 }, e: { c: 20, r: 2 } }, // Address group
    // single-column headers spanning both header rows (vertical merges)
    ...[4, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16].map((c) => ({ s: { c, r: 2 }, e: { c, r: 3 } })),
  ]

  ws["!cols"] = [
    { wch: 16 }, { wch: 16 }, { wch: 16 }, { wch: 16 }, { wch: 14 },
    { wch: 16 }, { wch: 14 }, { wch: 10 }, { wch: 14 }, { wch: 14 },
    { wch: 16 }, { wch: 16 }, { wch: 16 }, { wch: 16 }, { wch: 26 },
    { wch: 14 }, { wch: 14 }, { wch: 16 }, { wch: 16 }, { wch: 14 }, { wch: 14 },
  ]

  return ws
}

/**
 * Builds the "NOTE" sheet: reference lists, matching the legacy template's column
 * positions. A/B = Country code + name, D = Nationality, G = Date Format + Gender.
 */
function buildNoteSheet(): XLSX.WorkSheet {
  const rows: (string | number)[][] = []
  const set = (r: number, c: number, v: string | number) => {
    if (!rows[r]) rows[r] = []
    rows[r][c] = v
  }

  // Header row (index 0).
  set(0, 0, "COUNTRIES")
  set(0, 3, "NATIONALITIES")
  set(0, 6, "Date  Format")

  // Date Format + Gender block (col G).
  set(1, 6, "DD-MM-YYYY")
  set(4, 6, "Gender")
  set(5, 6, "Male")
  set(6, 6, "Female")

  // Country list — code (A) + name (B), Nationality (D), from row index 1 downward.
  COUNTRIES.forEach(([code, name], i) => {
    set(i + 1, 0, code)
    set(i + 1, 1, name)
    set(i + 1, 3, name)
  })

  const ws = XLSX.utils.aoa_to_sheet(rows)
  ws["!merges"] = [
    { s: { c: 0, r: 0 }, e: { c: 1, r: 0 } }, // "COUNTRIES" spans A:B
  ]
  ws["!cols"] = [
    { wch: 8 }, { wch: 28 }, { wch: 4 }, { wch: 24 }, { wch: 4 }, { wch: 4 }, { wch: 14 },
  ]
  return ws
}

/** Generates and triggers download of the Employees upload form workbook. */
export function downloadEmployeesForm() {
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, buildEmployeeSheet(), "EMPLOYEE")
  XLSX.utils.book_append_sheet(wb, buildNoteSheet(), "NOTE")
  XLSX.writeFile(wb, "WABOOKS_Sample_Employee_upload_EN.xlsx")
}
