export interface Loan { id: string; bank: string; accountNo: string; accountNickname: string; loanTitle: string; accountCategory: "Lines of Credit" | "General"; openingDate: string; maturityDate: string; currency: "USD" | "KHR"; loanCommitment: number; loanBalance: number; interestRate: number }

export const mockLoans: Loan[] = [
  { id: "1", bank: "ABA", accountNo: "Communication's D", accountNickname: "ABA 's D", loanTitle: "ITem testing", accountCategory: "Lines of Credit", openingDate: "25-10-2023", maturityDate: "25-10-2024", currency: "KHR", loanCommitment: 1000, loanBalance: 10000, interestRate: 1 },
  { id: "2", bank: "ABA", accountNo: "123456780", accountNickname: "ABA 6780", loanTitle: "Sokny Ran", accountCategory: "General", openingDate: "01-01-2024", maturityDate: "12-04-2025", currency: "USD", loanCommitment: 1000, loanBalance: 10000, interestRate: 0 },
  { id: "3", bank: "ABA", accountNo: "987654321", accountNickname: "ABA 4321", loanTitle: "Tela HQ", accountCategory: "General", openingDate: "01-01-2024", maturityDate: "12-04-2025", currency: "USD", loanCommitment: 50, loanBalance: 50, interestRate: 0 },
]
