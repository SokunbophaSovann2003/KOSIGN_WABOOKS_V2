export type AccountType = 'current_usd' | 'savings_usd' | 'current_khr' | 'savings_khr' | 'loan' | 'time_deposit'
export type InputType = 'manual' | 'api'
export type SyncResult = 'complete' | 'error'

export interface BankAccount {
  id: string
  bank: string
  accountNo: string
  accountType: AccountType
  accountNickname: string
  balance: number
  availableBalance: number
  currency: 'KHR' | 'USD'
  inputType: InputType
  lastUpdate: string
  syncResult?: SyncResult
}

export interface BankTransaction {
  id: string
  accountId: string
  date: string
  referenceNo: string
  description: string
  debit: number
  credit: number
  balance: number
  status: 'pending' | 'confirmed' | 'cancelled'
}
