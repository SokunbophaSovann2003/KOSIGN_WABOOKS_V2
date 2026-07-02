export interface ARContact { id: string; name: string; taxId: string; currency: "USD" | "KHR"; arBalance: number }

export const mockAccountReceivables: ARContact[] = [
  { id: "1", name: "kosign Tektia", taxId: "", currency: "USD", arBalance: 0 },
  { id: "2", name: "[USD] SOLO Trip (WEBILL)", taxId: "85519274684", currency: "USD", arBalance: 0 },
  { id: "3", name: "Mr. Rithynea", taxId: "0967242179", currency: "USD", arBalance: 789.24 },
  { id: "4", name: "2020JJ LOGISTICS", taxId: "K010-902001839", currency: "USD", arBalance: 229.98 },
  { id: "5", name: "ACLEDA Bank", taxId: "K001-800000002", currency: "USD", arBalance: 245.00 },
  { id: "6", name: "KOSIGN HQ", taxId: "K005-105018384", currency: "USD", arBalance: 44.00 },
  { id: "7", name: "Toyota", taxId: "", currency: "KHR", arBalance: 0 },
  { id: "8", name: "Lee JONG HYUK", taxId: "L001-100045049", currency: "KHR", arBalance: 0 },
]

export interface APContact { id: string; name: string; taxId: string; currency: "USD" | "KHR"; apBalance: number }

export const mockAccountPayables: APContact[] = [
  { id: "1", name: "ACLEDA Bank", taxId: "K001-800000002", currency: "USD", apBalance: 8500 },
  { id: "2", name: "Smart Axiata", taxId: "K001-700000003", currency: "USD", apBalance: 2350 },
  { id: "3", name: "PPCB Bank", taxId: "K001-300000007", currency: "USD", apBalance: 1200 },
  { id: "4", name: "FTB Cambodia", taxId: "K001-200000008", currency: "USD", apBalance: 4500 },
  { id: "5", name: "International Solutions", taxId: "N-900000015", currency: "USD", apBalance: 18500 },
  { id: "6", name: "Vietnam Airlines", taxId: "N-800000020", currency: "USD", apBalance: 3800 },
  { id: "7", name: "Toyota", taxId: "", currency: "KHR", apBalance: 0 },
]
