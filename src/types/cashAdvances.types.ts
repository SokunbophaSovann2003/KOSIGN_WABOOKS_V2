import type { Currency } from "./common"

export type CashAdvanceTxType = "Debit" | "Credit"

export interface CashAdvanceTransaction {
  id: string
  date: string
  name: string
  amount: number
  balance: number
  purposeAccount: string
  description: string
  reference: string
  type: CashAdvanceTxType
  settlementId?: string
  linkedCashBookEntryId?: string
}

export interface SignatureRow {
  requester: string
  firstManager: string
  accountManager: string
  bmHq: string
  extra: string
}

export interface CashAdvanceSettlement {
  id: string
  date: string
  documentNo: string
  subject: string
  description?: string
  noOfTransactions: number
  totalAmount: number
  balanceForwarded?: number
  totalCredit?: number
  totalDebit?: number
  endingBalance?: number
  signatures?: SignatureRow
  requestedOn: string
  requestedBy: string
  transactionIds: string[]
}

export type RequestStatus = "Pending" | "Approved" | "Rejected"

export interface ApprovalAction {
  id: string
  action: "Approved" | "Rejected"
  by: string
  at: string
  comment?: string
}

export interface CashAdvanceRequest {
  id: string
  date: string
  documentNo: string
  subject: string
  description?: string
  beneficiaryAccount?: string
  scheduledDate?: string
  requestingAmount: number
  noOfRequests: number
  signatures?: SignatureRow
  requestedOn: string
  requestedBy: string
  transactionId: string
  status: RequestStatus
  approvalHistory: ApprovalAction[]
}

export interface CashAdvanceLedger {
  id: string
  name: string
  balance: number
  currency: Currency
  lastTxDate: string
  lastTxAmount: number
  lastTxType: CashAdvanceTxType
  paymentMethod: string
  assignees: string[]
  isActive: boolean
  colorBar: string
  bankAccount: string
  transactions: CashAdvanceTransaction[]
  settlements: CashAdvanceSettlement[]
  requests: CashAdvanceRequest[]
}
