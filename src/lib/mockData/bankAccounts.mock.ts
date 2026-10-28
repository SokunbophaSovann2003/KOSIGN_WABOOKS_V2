export interface BankAccount { id: string; bank: string; accountNo: string; accountType: string; accountNickname: string; balance: number; availableBalance: number; currency: "USD" | "KHR"; inputType: "manual" | "api"; lastUpdate: string; syncResult: "Complete" | "Error" | null; isActive: boolean }

export const mockUSDAccounts: BankAccount[] = [
  { id: "1", bank: "Sacom", accountNo: "080-00-0251643", accountType: "Current (USD)", accountNickname: "Sacom 1643", balance: 179.12, availableBalance: 179.12, currency: "USD", inputType: "api", lastUpdate: "3+ months ago", syncResult: "Error", isActive: true },
  { id: "2", bank: "Sacom", accountNo: "080-0813382", accountType: "Savings (USD)", accountNickname: "Sacom 3382", balance: 307.75, availableBalance: 307.75, currency: "USD", inputType: "api", lastUpdate: "3+ months ago", syncResult: "Error", isActive: true },
  { id: "3", bank: "ABA", accountNo: "000747010", accountType: "Current (USD)", accountNickname: "ABA 7010", balance: 0, availableBalance: 0, currency: "USD", inputType: "manual", lastUpdate: "", syncResult: null, isActive: true },
  { id: "4", bank: "ACLEDA", accountNo: "002743826", accountType: "Savings (USD)", accountNickname: "ACLEDA 3826", balance: 0, availableBalance: 0, currency: "USD", inputType: "manual", lastUpdate: "", syncResult: null, isActive: true },
  { id: "5", bank: "PPCB", accountNo: "000168168", accountType: "Current (USD)", accountNickname: "PPCB 8168", balance: 0, availableBalance: 0, currency: "USD", inputType: "manual", lastUpdate: "", syncResult: null, isActive: true },
  { id: "6", bank: "ACLEDA", accountNo: "267-84-9039049030", accountType: "Savings (USD)", accountNickname: "ACLEDA 9030", balance: 0, availableBalance: 0, currency: "USD", inputType: "manual", lastUpdate: "", syncResult: null, isActive: true },
  { id: "7", bank: "SKB", accountNo: "889-57-82546", accountType: "Savings (USD)", accountNickname: "SKB 2546", balance: 8000, availableBalance: 0, currency: "USD", inputType: "manual", lastUpdate: "", syncResult: null, isActive: true },
  { id: "8", bank: "FTBC", accountNo: "300-00-1348179", accountType: "Current (USD)", accountNickname: "FTBC 8179", balance: 505, availableBalance: 505, currency: "USD", inputType: "api", lastUpdate: "3+ months ago", syncResult: "Complete", isActive: true },
  { id: "9", bank: "FTBC", accountNo: "300-00-1735644", accountType: "Current (USD)", accountNickname: "FTBC 5644", balance: 23512.40, availableBalance: 23512.40, currency: "USD", inputType: "api", lastUpdate: "3+ months ago", syncResult: "Complete", isActive: true },
]

export const mockKHRAccounts: BankAccount[] = [
  { id: "10", bank: "ABA", accountNo: "000747010", accountType: "Current (KHR)", accountNickname: "ABA 7010", balance: 0, availableBalance: 0, currency: "KHR", inputType: "manual", lastUpdate: "", syncResult: null, isActive: true },
  { id: "11", bank: "ACLEDA", accountNo: "002743826", accountType: "Savings (KHR)", accountNickname: "ACLEDA 3826", balance: 0, availableBalance: 0, currency: "KHR", inputType: "manual", lastUpdate: "", syncResult: null, isActive: true },
  { id: "12", bank: "Sacom", accountNo: "080000813412", accountType: "Savings (KHR)", accountNickname: "Sacom 3412", balance: 0, availableBalance: 0, currency: "KHR", inputType: "api", lastUpdate: "3+ months ago", syncResult: "Error", isActive: true },
]
