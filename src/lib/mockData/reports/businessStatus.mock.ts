export interface BusinessStatusRow { id: string; date: string; contactId?: string; name: string; taxId: string; currency: "USD" | "KHR"; sales: number; expenses: number; received: number; paid: number; isUnknown?: boolean }

export const mockBusinessStatus: BusinessStatusRow[] = [
  { id: "1", date: "07-04-2025", name: "da", taxId: "", currency: "USD", sales: 13.20, expenses: 0, received: 13.20, paid: 0 },
  { id: "2", date: "31-03-2025", name: "2020 JJ Beong Kengkong", taxId: "K010-902001839", currency: "USD", sales: 44.45, expenses: 0, received: 0, paid: 0 },
  { id: "3", date: "08-03-2025", name: "[USD] Chyleong (WEBILL)", taxId: "077875327", currency: "USD", sales: 0, expenses: 0, received: 0, paid: 120 },
  { id: "4", date: "07-03-2025", name: "[USD] Pov Chim (WEBILL)", taxId: "093769684", currency: "USD", sales: 0, expenses: 20, received: 0, paid: 120 },
  { id: "5", date: "04-03-2025", name: "[USD] Nhim Chanborey", taxId: "0967242179", currency: "USD", sales: 0, expenses: 20, received: 0, paid: 120 },
  { id: "6", date: "01-03-2025", name: "2020JJ", taxId: "K010-902001839", currency: "USD", sales: 0, expenses: 12, received: 0, paid: 72 },
  { id: "7", date: "10-02-2025", name: "2020 JJ Beong Kengkong", taxId: "K010-902001839", currency: "USD", sales: 1, expenses: 0, received: 0, paid: 0 },
  { id: "8", date: "06-02-2025", name: "2020 JJ Beong Kengkong", taxId: "K010-902001839", currency: "USD", sales: 244.44, expenses: 0, received: 0, paid: 0 },
  { id: "9", date: "31-01-2025", name: "2020JJ", taxId: "K010-902001839", currency: "USD", sales: 2.33, expenses: 0, received: 1.33, paid: 0 },
  { id: "10", date: "31-01-2025", name: "2020 JJ Beong Kengkong", taxId: "K010-902001839", currency: "USD", sales: 11.47, expenses: 0, received: 0, paid: 0 },
]
