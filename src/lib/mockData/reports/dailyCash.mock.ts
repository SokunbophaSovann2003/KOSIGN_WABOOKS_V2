export interface DailyCashSummary { currency: "USD" | "KHR"; total: number; cash: number; currentAccounts: number; savingsAccounts: number; timeDeposits: number; loan: number }
export interface DailyCashAccount { type: string; bank?: string; accountNo?: string; currency: string; openingBalance: number; noOfDebits: number; debit: number; noOfCredits: number; credit: number; balance: number }

export const mockDailyCashSummary = {
  khr: { currency: "KHR" as const, total: 18673374, cash: 16181863, currentAccounts: 1195451, savingsAccounts: 1268060, timeDeposits: 28000, loan: 0 },
  usd: { currency: "USD" as const, total: 332929.48, cash: 302055.94, currentAccounts: 25583.54, savingsAccounts: 60.00, timeDeposits: 5230.00, loan: 0.00 },
}

export const mockDailyCashAccounts: DailyCashAccount[] = [
  { type: "Cash", currency: "KHR", openingBalance: 16181863, noOfDebits: 0, debit: 0, noOfCredits: 0, credit: 0, balance: 16181863 },
  { type: "Cash", currency: "USD", openingBalance: 302055.94, noOfDebits: 0, debit: 0, noOfCredits: 0, credit: 0, balance: 302055.94 },
  { type: "Current Account", bank: "ABA", accountNo: "005905900", currency: "KHR", openingBalance: 0, noOfDebits: 0, debit: 0, noOfCredits: 0, credit: 0, balance: 0 },
  { type: "Current Account", bank: "FTBC", accountNo: "300-00-1348179", currency: "USD", openingBalance: 505, noOfDebits: 0, debit: 0, noOfCredits: 0, credit: 0, balance: 505 },
  { type: "Current Account", bank: "FTBC", accountNo: "300-00-1735644", currency: "USD", openingBalance: 23512.40, noOfDebits: 0, debit: 0, noOfCredits: 0, credit: 0, balance: 23512.40 },
  { type: "Savings Account", bank: "Sacom", accountNo: "080-0813382", currency: "USD", openingBalance: 307.75, noOfDebits: 0, debit: 0, noOfCredits: 0, credit: 0, balance: 307.75 },
  { type: "Savings Account", bank: "SKB", accountNo: "889-57-82546", currency: "USD", openingBalance: 8000, noOfDebits: 0, debit: 0, noOfCredits: 0, credit: 0, balance: 8000 },
]
