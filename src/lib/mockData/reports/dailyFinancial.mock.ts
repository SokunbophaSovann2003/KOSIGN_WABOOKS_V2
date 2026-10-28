export interface DailyFinancialAccount { bank: string; accountNo: string; accountNickname: string; currency: string; noOfDebits: number; debit: number; noOfCredits: number; credit: number; balance: number; section: "current" | "savings" | "time_deposit" | "loan" }

export const mockDailyFinancial: DailyFinancialAccount[] = [
  { bank: "ABA", accountNo: "005905900", accountNickname: "MS Soush Monika", currency: "KHR", noOfDebits: 0, debit: 0, noOfCredits: 0, credit: 0, balance: 0, section: "current" },
  { bank: "ACLEDA", accountNo: "000747010", accountNickname: "ACLEDA KHR Main", currency: "KHR", noOfDebits: 0, debit: 0, noOfCredits: 0, credit: 0, balance: 0, section: "current" },
  { bank: "FTBC", accountNo: "300-00-1348179", accountNickname: "FTBC 8179", currency: "USD", noOfDebits: 0, debit: 0, noOfCredits: 0, credit: 0, balance: 505, section: "current" },
  { bank: "FTBC", accountNo: "300-00-1735644", accountNickname: "FTBC 5644", currency: "USD", noOfDebits: 0, debit: 0, noOfCredits: 0, credit: 0, balance: 23512.40, section: "current" },
  { bank: "Sacom", accountNo: "080-0813382", accountNickname: "Sacom 3382", currency: "USD", noOfDebits: 0, debit: 0, noOfCredits: 0, credit: 0, balance: 307.75, section: "savings" },
  { bank: "SKB", accountNo: "889-57-82546", accountNickname: "SKB 2546", currency: "USD", noOfDebits: 0, debit: 0, noOfCredits: 0, credit: 0, balance: 8000, section: "savings" },
]
