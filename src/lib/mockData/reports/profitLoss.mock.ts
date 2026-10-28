// V1-shape P&L hierarchy: Type → (No-Purpose bucket + Groups → Purposes → Items)
// Amounts stored in KHR (canonical). UI converts to USD when base currency = USD.

export interface PLItem {
  id: string
  label: string
  amount: number
  purposeKey?: string
}

export interface PLPurpose {
  id: string
  label: string
  amount: number
  items: PLItem[]
}

export interface PLGroup {
  id: string
  label: string
  amount: number
  purposes: PLPurpose[]
}

export interface PLType {
  id: string
  label: string
  amount: number
  noPurpose: { label: string; amount: number; purposeKey?: string }
  groups: PLGroup[]
}

export const mockProfitLossKhr: PLType[] = [
  {
    id: "sales",
    label: "1. Sales",
    amount: 56_598_964,
    noPurpose: { label: "Sales with No-Purpose/Account", amount: 53_493_072, purposeKey: "no-purpose-sales" },
    groups: [
      {
        id: "sales-group",
        label: "Sales",
        amount: 3_105_892,
        purposes: [
          {
            id: "general-sales",
            label: "General Sales",
            amount: 3_105_892,
            items: [
              { id: "ar", label: "Account Receivable", amount: 2_112_697, purposeKey: "ar" },
              { id: "giseng", label: "Giseng", amount: 10_500, purposeKey: "giseng" },
              { id: "spray", label: "spray", amount: 982_695, purposeKey: "spray" },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "purchases",
    label: "2. Purchases",
    amount: 11_787_332,
    noPurpose: { label: "Purchases with No-Purpose/Account", amount: 11_137_149, purposeKey: "no-purpose-purchases" },
    groups: [
      {
        id: "purchases-group",
        label: "Purchases",
        amount: 48_132,
        purposes: [
          {
            id: "general-purchase",
            label: "General Purchase",
            amount: 48_132,
            items: [
              { id: "office", label: "Office Supplies", amount: 18_000, purposeKey: "office" },
              { id: "utilities", label: "Utilities", amount: 22_000, purposeKey: "utilities" },
              { id: "transport", label: "Travel & Transport", amount: 8_132, purposeKey: "transport" },
            ],
          },
        ],
      },
    ],
  },
]

export interface PLDetailRow {
  date: string
  purposeAccount: string
  description: string
  contacts: string
  currency: string
  amount: number
}

export const mockPLDetails: Record<string, PLDetailRow[]> = {
  "ar": [
    { date: "30-03-2026", purposeAccount: "Account Receivable", description: "", contacts: "Mr. Rithynea", currency: "USD", amount: 44.00 },
    { date: "11-03-2026", purposeAccount: "Account Receivable", description: "", contacts: "ACLEDA Bank", currency: "USD", amount: 245.00 },
  ],
  "giseng": [
    { date: "30-03-2026", purposeAccount: "Giseng", description: "", contacts: "2020JJ LOGISTICS", currency: "USD", amount: 5.00 },
    { date: "11-03-2026", purposeAccount: "Giseng", description: "", contacts: "HANA BUFFET", currency: "USD", amount: 5.00 },
  ],
  "spray": [
    { date: "11-03-2026", purposeAccount: "spray", description: "", contacts: "ACLEDA Bank", currency: "USD", amount: 245.00 },
  ],
  "office": [
    { date: "07-03-2025", purposeAccount: "Office Supplies", description: "", contacts: "Pov Chim", currency: "USD", amount: 20.00 },
  ],
  "utilities": [
    { date: "08-03-2025", purposeAccount: "Utilities", description: "", contacts: "Chyleong", currency: "USD", amount: 110.00 },
  ],
  "transport": [
    { date: "04-03-2025", purposeAccount: "Travel & Transport", description: "", contacts: "Nhim Chanborey", currency: "USD", amount: 20.00 },
  ],
}
