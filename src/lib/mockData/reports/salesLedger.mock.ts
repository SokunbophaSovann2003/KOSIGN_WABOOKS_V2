export interface SalesLedgerTransaction { id: string; date: string; supplyPrice: number; vat: number; salesAmt: number; receivedAmt: number; arBalance: number; docNo: string; type: string }
export interface SalesLedgerContact { id: string; name: string; taxId: string; currency: "USD" | "KHR"; projectSite: string; openingBalance: number; isUnknown?: boolean; transactions: SalesLedgerTransaction[] }

export const mockSalesLedger: SalesLedgerContact[] = [
  { id: "1", name: "AMK Staff", taxId: "K002-1070159789", currency: "KHR", projectSite: "All", openingBalance: 55954568, transactions: [] },
  { id: "2", name: "HOTECH", taxId: "K005-901504041", currency: "KHR", projectSite: "All", openingBalance: 8248920, transactions: [] },
  { id: "3", name: "KOSIGN HQ", taxId: "K005-105018384", currency: "USD", projectSite: "All", openingBalance: 0, transactions: [
    { id: "1", date: "26-03-2026", supplyPrice: 40, vat: 4, salesAmt: 44, receivedAmt: 0, arBalance: 44, docNo: "IV20260326001", type: "Tax Invoice" },
    { id: "2", date: "11-03-2026", supplyPrice: 5, vat: 0, salesAmt: 5, receivedAmt: 5, arBalance: 0, docNo: "IV20260311001", type: "Tax Invoice" },
  ]},
  { id: "4", name: "2020JJ LOGISTICS", taxId: "K010-902001839", currency: "USD", projectSite: "All", openingBalance: 0, transactions: [
    { id: "1", date: "30-03-2026", supplyPrice: 209.07, vat: 20.91, salesAmt: 229.98, receivedAmt: 0, arBalance: 229.98, docNo: "IV20260330001", type: "Tax Invoice" },
  ]},
  { id: "5", name: "ACLEDA Bank", taxId: "K001-800000002", currency: "USD", projectSite: "All", openingBalance: 0, transactions: [
    { id: "1", date: "11-03-2026", supplyPrice: 245, vat: 0, salesAmt: 245, receivedAmt: 0, arBalance: 245, docNo: "IV20260311005", type: "Tax Invoice" },
  ]},
]
