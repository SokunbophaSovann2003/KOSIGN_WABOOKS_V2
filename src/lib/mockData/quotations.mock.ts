export interface QuotationItem {
  id: string
  item: string
  specification: string
  quantity: number
  uom: string
  unitPrice: number
  discount: number
  amount: number
  tax: number
  remarks: string
}

export type DiscountMode = "amount" | "rate"

export interface Quotation {
  id: string
  date: string
  name: string
  currency: "USD" | "KHR"
  amount: number
  amountKHR: number
  status: "Pending" | "In Progress" | "On Hold" | "Complete"
  description: string
  documentNo: string
  author: string
  lastModifiedDate: string
  lastModifiedBy: string
  contactId: string
  taxId: string
  representative: string
  billingInfo: string
  paymentTerms?: string
  issueDate: string
  dueDate: string
  notes: string
  items: QuotationItem[]
  discountMode?: DiscountMode
  attachments?: string[]
}

const quotationsSeed: Quotation[] = [
  {
    id: "1",
    date: "26-03-2026",
    name: "KOSIGN Cambodia",
    currency: "USD",
    amount: 41.8,
    amountKHR: 167234,
    status: "On Hold",
    description: "Software maintenance services",
    documentNo: "Q-20260326001",
    author: "Heng Hab",
    lastModifiedDate: "26-03-2026",
    lastModifiedBy: "Heng Hab",
    contactId: "c001",
    taxId: "K010-902001839",
    representative: "Chol YOUNG GILL",
    billingInfo:
      "2020JUN LOGISTICS CO., LTD\nBuilding 42, 2nd Floor\nPhnom Penh, Cambodia",
    issueDate: "26-03-2026",
    dueDate: "09-04-2026",
    notes: "Payment Method: Bank Transfer\nBank: ACLEDA Bank",
    items: [
      {
        id: "1",
        item: "Software Maintenance",
        specification: "Monthly",
        quantity: 19,
        uom: "Month",
        unitPrice: 2.0,
        discount: 0,
        amount: 38.0,
        tax: 3.8,
        remarks: "",
      },
    ],
    attachments: ["KOSIGN Product.pptx", "Maintenance scope.pdf"],
  },
  {
    id: "2",
    date: "15-03-2026",
    name: "ACLEDA Bank",
    currency: "USD",
    amount: 1500.0,
    amountKHR: 6009000,
    status: "Complete",
    description: "Annual license fee",
    documentNo: "Q-20260315001",
    author: "Heng Hab",
    lastModifiedDate: "15-03-2026",
    lastModifiedBy: "Heng Hab",
    contactId: "c002",
    taxId: "K001-800000002",
    representative: "In Channy",
    billingInfo: "#61, Preah Monivong Blvd\nPhnom Penh, Cambodia",
    issueDate: "15-03-2026",
    dueDate: "15-04-2026",
    notes: "",
    items: [
      {
        id: "1",
        item: "Annual License",
        specification: "Enterprise",
        quantity: 1,
        uom: "Year",
        unitPrice: 1500.0,
        discount: 0,
        amount: 1500.0,
        tax: 0,
        remarks: "",
      },
    ],
  },
  {
    id: "3",
    date: "10-03-2026",
    name: "NagaWorld",
    currency: "USD",
    amount: 3200.0,
    amountKHR: 12812800,
    status: "Pending",
    description: "System integration project",
    documentNo: "Q-20260310001",
    author: "Chan Youvita",
    lastModifiedDate: "10-03-2026",
    lastModifiedBy: "Chan Youvita",
    contactId: "c006",
    taxId: "K001-400000006",
    representative: "Chen Lip Keong",
    billingInfo:
      "Samdach Techo Hun Sen Park\nPhnom Penh, Cambodia",
    issueDate: "10-03-2026",
    dueDate: "10-04-2026",
    notes: "",
    items: [
      {
        id: "1",
        item: "System Integration",
        specification: "Phase 1",
        quantity: 1,
        uom: "Project",
        unitPrice: 3000.0,
        discount: 0,
        amount: 3000.0,
        tax: 200,
        remarks: "",
      },
    ],
  },
  {
    id: "4",
    date: "05-03-2026",
    name: "Cambodia Brewery",
    currency: "USD",
    amount: 850.0,
    amountKHR: 3403500,
    status: "Complete",
    description: "IT support package",
    documentNo: "Q-20260305001",
    author: "Heng Hab",
    lastModifiedDate: "05-03-2026",
    lastModifiedBy: "Heng Hab",
    contactId: "c004",
    taxId: "K001-600000004",
    representative: "Roland Bouchara",
    billingInfo:
      "Phum Veal Sbov\nSangkat Chak Angre Leu\nPhnom Penh",
    issueDate: "05-03-2026",
    dueDate: "05-04-2026",
    notes: "",
    items: [
      {
        id: "1",
        item: "IT Support",
        specification: "Basic Package",
        quantity: 1,
        uom: "Package",
        unitPrice: 850.0,
        discount: 0,
        amount: 850.0,
        tax: 0,
        remarks: "",
      },
    ],
  },
  {
    id: "5",
    date: "01-03-2026",
    name: "Smart Axiata",
    currency: "KHR",
    amount: 12000000,
    amountKHR: 12000000,
    status: "In Progress",
    description: "Network setup services",
    documentNo: "Q-20260301001",
    author: "Chan Youvita",
    lastModifiedDate: "01-03-2026",
    lastModifiedBy: "Chan Youvita",
    contactId: "c003",
    taxId: "K001-700000003",
    representative: "Thomas Hundt",
    billingInfo: "#464, Preah Monivong Blvd\nPhnom Penh, Cambodia",
    issueDate: "01-03-2026",
    dueDate: "01-04-2026",
    notes: "",
    items: [
      {
        id: "1",
        item: "Network Setup",
        specification: "Full Setup",
        quantity: 1,
        uom: "Service",
        unitPrice: 12000000,
        discount: 0,
        amount: 12000000,
        tax: 0,
        remarks: "",
      },
    ],
  },
  ...generateBulkQuotations(),
]

// Generate bulk mock quotations across multiple years for V1-like list density.
function generateBulkQuotations(): Quotation[] {
  const customers: Array<{ name: string; tag?: string; cur: "USD" | "KHR"; taxId: string; rep: string; cid: string }> = [
    { name: "Pentest Customer", tag: "WEBILL", cur: "USD", taxId: "855123123123", rep: "Pentest Customer", cid: "c101" },
    { name: "2020 JJ Beong Kengkong", cur: "USD", taxId: "K001-500005001", rep: "Mr. J. Rithynee", cid: "c102" },
    { name: "Sok Chea", tag: "WEBILL", cur: "KHR", taxId: "K001-500005002", rep: "Sok Chea", cid: "c103" },
    { name: "Chan Youvita", tag: "WEBILL", cur: "USD", taxId: "K001-500005003", rep: "Chan Youvita", cid: "c104" },
    { name: "AROM DESIGN CO., LTD.", cur: "USD", taxId: "K001-500005004", rep: "Som Vy", cid: "c105" },
    { name: "PRIME MF", cur: "USD", taxId: "K001-500005005", rep: "Director", cid: "c106" },
    { name: "Mr. J Rithynee100", cur: "USD", taxId: "K001-500005006", rep: "Mr. J Rithynee", cid: "c107" },
    { name: "testemail", cur: "KHR", taxId: "K001-500005007", rep: "Test User", cid: "c108" },
    { name: "Pentest Customer", tag: "WEBILL", cur: "USD", taxId: "855123123124", rep: "Pentest Customer", cid: "c109" },
  ]

  const authors = ["Chamnab", "Heng Hab", "Chou Kimleng", "Chan Youvita"]
  const statuses: Quotation["status"][] = ["Pending", "Pending", "Pending", "Complete", "In Progress"]
  const descriptions = [
    "Software maintenance services",
    "Annual license fee",
    "System integration",
    "Network setup",
    "Consulting services",
    "",
    "POS hardware",
    "Custom development",
    "",
  ]

  const results: Quotation[] = []
  // Spread dates from 2024 through 2026 (densified in May–June 2026 to test scroll)
  const dateSeeds: Array<[number, number, number]> = [
    [12, 5, 2026], [11, 5, 2026], [8, 5, 2026],
    [13, 5, 2026], [14, 5, 2026], [15, 5, 2026], [16, 5, 2026], [17, 5, 2026],
    [18, 5, 2026], [19, 5, 2026], [20, 5, 2026], [21, 5, 2026], [22, 5, 2026],
    [23, 5, 2026], [24, 5, 2026], [25, 5, 2026], [26, 5, 2026], [27, 5, 2026],
    [28, 5, 2026], [29, 5, 2026], [30, 5, 2026], [31, 5, 2026],
    [1, 6, 2026], [2, 6, 2026], [3, 6, 2026], [4, 6, 2026],
    [6, 5, 2026], [7, 5, 2026], [9, 5, 2026], [10, 5, 2026],
    [5, 5, 2026], [6, 5, 2026], [7, 5, 2026], [8, 5, 2026],
    [24, 7, 2025], [19, 5, 2025],
    [19, 5, 2025], [19, 5, 2025], [30, 4, 2025], [10, 4, 2025], [14, 1, 2025],
    [10, 12, 2024], [3, 9, 2024], [15, 8, 2024], [22, 7, 2024], [5, 6, 2024],
    [18, 5, 2024], [2, 4, 2024], [27, 2, 2024], [14, 1, 2024], [8, 11, 2023],
    [12, 9, 2023], [3, 7, 2023], [25, 4, 2023], [10, 2, 2023], [14, 12, 2022],
  ]
  let seq = 1
  for (const [d, m, y] of dateSeeds) {
    const cust = customers[seq % customers.length]
    const author = authors[seq % authors.length]
    const status = statuses[seq % statuses.length]
    const description = descriptions[seq % descriptions.length]
    const amount = cust.cur === "USD"
      ? Math.round((50 + (seq * 137) % 27500) * 100) / 100
      : Math.round((1 + (seq * 13) % 11) * 1000)
    const dateStr = `${String(d).padStart(2, "0")}-${String(m).padStart(2, "0")}-${y}`
    const dueDay = Math.min(28, d + 14)
    const dueStr = `${String(dueDay).padStart(2, "0")}-${String(m).padStart(2, "0")}-${y}`
    results.push({
      id: `bulk-${seq}`,
      date: dateStr,
      name: cust.tag ? `${cust.name} (${cust.tag})` : cust.name,
      currency: cust.cur,
      amount,
      amountKHR: cust.cur === "KHR" ? amount : Math.round(amount * 4026),
      status,
      description,
      documentNo: `Q-${y}${String(m).padStart(2, "0")}${String(d).padStart(2, "0")}${String(seq).padStart(3, "0")}`,
      author,
      lastModifiedDate: dateStr,
      lastModifiedBy: author,
      contactId: cust.cid,
      taxId: cust.taxId,
      representative: cust.rep,
      billingInfo: `${cust.name}\n${cust.taxId}`,
      issueDate: dateStr,
      dueDate: dueStr,
      notes: "",
      items: [
        {
          id: "1",
          item: "Service",
          specification: "",
          quantity: 1,
          uom: "",
          unitPrice: amount,
          discount: 0,
          amount,
          tax: 0,
          remarks: "",
        },
      ],
    })
    seq++
  }
  return results
}

import { createPersistedArray } from "@/lib/api/persisted-store"

const quotationsPersist = createPersistedArray<Quotation>("wabooks-quotations", quotationsSeed, 4)

export const mockQuotations: Quotation[] = quotationsPersist.data
export const saveQuotations = quotationsPersist.save
