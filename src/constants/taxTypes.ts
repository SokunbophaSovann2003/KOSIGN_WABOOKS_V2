export const TAX_TYPES = [
  { value: 'vat_10', label: 'VAT 10%', rate: 0.10 },
  { value: 'vat_0', label: 'VAT 0%', rate: 0.00 },
  { value: 'vat_exempt', label: 'VAT Exemption', rate: 0.00 },
] as const

export const WHT_TYPES = [
  { value: 'wht_15', label: 'WHT 15%', rate: 0.15 },
  { value: 'wht_14', label: 'WHT 14%', rate: 0.14 },
  { value: 'wht_6', label: 'WHT 6%', rate: 0.06 },
  { value: 'wht_4', label: 'WHT 4%', rate: 0.04 },
] as const

export type TaxType = typeof TAX_TYPES[number]['value']
export type WhtType = typeof WHT_TYPES[number]['value']
