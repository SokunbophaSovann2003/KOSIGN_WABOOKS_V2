import { createPersistedArray } from "@/lib/api/persisted-store"

export interface BankTransaction { id: string; date: string; time?: string; bank: string; accountNo: string; accountType: string; accountNickname: string; refNo?: string; deposit: number; withdrawal: number; balance: number; remarks: string; memo: string; currency: "USD" | "KHR"; inputType: "manual" | "api" }

const bankTransactionsSeed: BankTransaction[] = [
  { id: "1", date: "11-03-2026", time: "10:07:22", bank: "ACLEDA", accountNo: "002743826", accountType: "Savings (USD)", accountNickname: "ACLEDA 3826", refNo: "REF-2026-001", deposit: 5, withdrawal: 0, balance: 5, remarks: "", memo: "", currency: "USD", inputType: "manual" },
  { id: "2", date: "11-06-2025", time: "15:42:04", bank: "ABA", accountNo: "000747010", accountType: "Current (USD)", accountNickname: "ABA 7010", refNo: "REF-2025-002", deposit: 10, withdrawal: 0, balance: 10, remarks: "", memo: "", currency: "USD", inputType: "manual" },
  { id: "3", date: "31-12-2024", bank: "FTBC", accountNo: "300-00-1735644", accountType: "Current (USD)", accountNickname: "FTBC 5644", refNo: "API-2024-003", deposit: 0, withdrawal: 0.40, balance: 23512.40, remarks: "Debit Arrangement Tax Capitalise Schedule", memo: "", currency: "USD", inputType: "api" },
  { id: "4", date: "31-12-2024", bank: "FTBC", accountNo: "300-00-1735644", accountType: "Current (USD)", accountNickname: "FTBC 5644", refNo: "API-2024-004", deposit: 9.95, withdrawal: 0, balance: 23512.80, remarks: "Interest - Capitalise Credit Interest Capitalised", memo: "", currency: "USD", inputType: "api" },
  { id: "5", date: "31-12-2024", bank: "FTBC", accountNo: "300-00-1735644", accountType: "Current (USD)", accountNickname: "FTBC 5644", refNo: "API-2024-005", deposit: 10, withdrawal: 0, balance: 23502.85, remarks: "CASH DEPOSIT LCY CASH FROM KOSIGN", memo: "", currency: "USD", inputType: "api" },
  { id: "6", date: "06-05-2024", time: "09:14:33", bank: "ABA", accountNo: "000747010", accountType: "Current (USD)", accountNickname: "ABA 7010", refNo: "REF-2024-006", deposit: 0, withdrawal: 7, balance: 3, remarks: "", memo: "", currency: "USD", inputType: "manual" },
  { id: "7", date: "30-11-2024", bank: "FTBC", accountNo: "300-00-1735644", accountType: "Current (USD)", accountNickname: "FTBC 5644", refNo: "API-2024-007", deposit: 0, withdrawal: 0.38, balance: 23492.85, remarks: "Debit Arrangement Tax Capitalise Schedule", memo: "", currency: "USD", inputType: "api" },
  { id: "8", date: "30-11-2024", bank: "FTBC", accountNo: "300-00-1735644", accountType: "Current (USD)", accountNickname: "FTBC 5644", refNo: "API-2024-008", deposit: 9.62, withdrawal: 0, balance: 23493.23, remarks: "Interest - Capitalise Credit Interest Capitalised", memo: "", currency: "USD", inputType: "api" },
  { id: "9", date: "31-10-2024", bank: "FTBC", accountNo: "300-00-1735644", accountType: "Current (USD)", accountNickname: "FTBC 5644", refNo: "API-2024-009", deposit: 0, withdrawal: 0.40, balance: 23483.61, remarks: "Debit Arrangement Tax Capitalise Schedule", memo: "", currency: "USD", inputType: "api" },
  { id: "10", date: "31-10-2024", bank: "FTBC", accountNo: "300-00-1735644", accountType: "Current (USD)", accountNickname: "FTBC 5644", refNo: "API-2024-010", deposit: 9.94, withdrawal: 0, balance: 23484.01, remarks: "Interest - Capitalise Credit Interest Capitalised", memo: "", currency: "USD", inputType: "api" },
  { id: "11", date: "27-04-2026", time: "11:32:00", bank: "ABA", accountNo: "000747010", accountType: "Current (USD)", accountNickname: "ABA 7010", refNo: "REF-2026-011", deposit: 0, withdrawal: 10, balance: 0, remarks: "", memo: "", currency: "USD", inputType: "manual" },
]

const bankTransactionsPersist = createPersistedArray<BankTransaction>(
  "wabooks-bank-transactions",
  bankTransactionsSeed,
  3,
)
export const mockBankTransactions: BankTransaction[] = bankTransactionsPersist.data
export const saveBankTransactions = bankTransactionsPersist.save
