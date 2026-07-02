export interface ExpenseLedgerTransaction {
  id: string
  date: string
  supplyPrice: number
  vat: number
  expensesAmt: number
  paidAmt: number
  apBalance: number
  docNo: string
  type: string
}

export interface ExpenseLedgerContact {
  id: string
  name: string
  taxId: string
  currency: "USD" | "KHR"
  projectSite: string
  openingBalance: number
  isUnknown?: boolean
  transactions: ExpenseLedgerTransaction[]
}

export const mockExpenseLedger: ExpenseLedgerContact[] = [
  {
    id: "1",
    name: "[USD] Chyleong (WEBILL)",
    taxId: "077875327",
    currency: "USD",
    projectSite: "All",
    openingBalance: 120,
    transactions: [
      { id: "1", date: "08-03-2025", supplyPrice: 100, vat: 10, expensesAmt: 110, paidAmt: 110, apBalance: 0, docNo: "EX20250308001", type: "Expense" },
    ],
  },
  {
    id: "2",
    name: "[USD] Pov Chim (WEBILL)",
    taxId: "093769684",
    currency: "USD",
    projectSite: "All",
    openingBalance: 0,
    transactions: [
      { id: "1", date: "07-03-2025", supplyPrice: 18.18, vat: 1.82, expensesAmt: 20, paidAmt: 20, apBalance: 0, docNo: "EX20250307001", type: "Expense" },
      { id: "2", date: "07-03-2025", supplyPrice: 100, vat: 10, expensesAmt: 110, paidAmt: 0, apBalance: 110, docNo: "EX20250307002", type: "Expense" },
    ],
  },
  {
    id: "3",
    name: "[USD] Nhim Chanborey",
    taxId: "0967242179",
    currency: "USD",
    projectSite: "All",
    openingBalance: 0,
    transactions: [
      { id: "1", date: "04-03-2025", supplyPrice: 18.18, vat: 1.82, expensesAmt: 20, paidAmt: 120, apBalance: -100, docNo: "EX20250304001", type: "Expense" },
    ],
  },
  {
    id: "4",
    name: "2020JJ",
    taxId: "K010-902001839",
    currency: "KHR",
    projectSite: "All",
    openingBalance: 292800,
    transactions: [],
  },
]
