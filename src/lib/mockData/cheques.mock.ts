import { createPersistedArray } from "@/lib/api/persisted-store"

export type ChequeStatus = "Issued" | "Cleared" | "Cancelled"
export interface Cheque { id: string; date: string; type: "Credit" | "Debit"; name: string; currency: "USD" | "KHR"; amount: number; issuedBank: string; chequeNo: string; purposeAccount: string; status: ChequeStatus; description: string; proof: string }

const chequesSeed: Cheque[] = [
  { id: "1", date: "28-09-2023", type: "Debit", name: "2020 JJ Beong Kengkong", currency: "USD", amount: 111, issuedBank: "AMRET", chequeNo: "46332863", purposeAccount: "A/P Paid", status: "Issued", description: "", proof: "" },
  { id: "2", date: "29-06-2023", type: "Credit", name: "2020 JJ Beong Kengkong", currency: "USD", amount: 32111, issuedBank: "ABA", chequeNo: "3131313", purposeAccount: "", status: "Issued", description: "", proof: "receipt.pdf" },
  { id: "3", date: "17-01-2023", type: "Credit", name: "Baby Outlet", currency: "USD", amount: 6, issuedBank: "ABA", chequeNo: "039999933", purposeAccount: "A/R Received", status: "Issued", description: "", proof: "" },
  { id: "4", date: "29-12-2022", type: "Debit", name: "Baby Outlet", currency: "USD", amount: 150, issuedBank: "AMK", chequeNo: "32697", purposeAccount: "A/P Paid", status: "Issued", description: "", proof: "" },
  { id: "5", date: "29-12-2022", type: "Debit", name: "Baby Outlet", currency: "USD", amount: 300, issuedBank: "ABA", chequeNo: "369821", purposeAccount: "A/P Paid", status: "Issued", description: "", proof: "" },
  { id: "6", date: "26-12-2022", type: "Credit", name: "Baby Outlet", currency: "USD", amount: 150, issuedBank: "ABA", chequeNo: "46747688", purposeAccount: "A/R Received", status: "Issued", description: "", proof: "" },
  { id: "7", date: "08-12-2022", type: "Debit", name: "HOTECH", currency: "KHR", amount: 4000, issuedBank: "ACLEDA", chequeNo: "567788", purposeAccount: "Simplified Receipt Paid", status: "Issued", description: "Testing", proof: "" },
  { id: "8", date: "07-12-2022", type: "Credit", name: "WeBOOKS Default", currency: "USD", amount: 688, issuedBank: "ACLEDA", chequeNo: "88999", purposeAccount: "A/R Received", status: "Issued", description: "", proof: "" },
  { id: "9", date: "06-12-2022", type: "Debit", name: "Hana Buffet", currency: "USD", amount: 8.22, issuedBank: "ACLEDA", chequeNo: "8999", purposeAccount: "A/P Paid", status: "Issued", description: "", proof: "" },
  { id: "10", date: "24-11-2022", type: "Debit", name: "Hana Buffet", currency: "USD", amount: 100, issuedBank: "ABA", chequeNo: "000123456789", purposeAccount: "Simplified Receipt Paid", status: "Issued", description: "", proof: "" },
  { id: "11", date: "17-11-2022", type: "Debit", name: "Hana Buffet", currency: "USD", amount: 200, issuedBank: "ACLEDA", chequeNo: "E11111111111", purposeAccount: "Simplified Receipt Paid", status: "Issued", description: "", proof: "" },
  { id: "12", date: "04-11-2022", type: "Debit", name: "HOTECH", currency: "KHR", amount: 12000, issuedBank: "ABA", chequeNo: "324234234234213", purposeAccount: "Simplified Receipt Paid", status: "Issued", description: "", proof: "" },
]

const chequesPersist = createPersistedArray<Cheque>("wabooks-cheques", chequesSeed, 2)
export const mockCheques: Cheque[] = chequesPersist.data
export const saveCheques = chequesPersist.save
