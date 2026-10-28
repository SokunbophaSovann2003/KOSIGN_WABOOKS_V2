export interface CompanyProfile {
  id: string
  nameEn: string
  nameKh: string
  registrationNo: string
  vatTin: string
  taxOffice: string
  phone: string
  email: string
  website?: string
  address: { line1: string; line2?: string; city: string; country: string }
  logo?: string
  defaultCurrency: 'KHR' | 'USD'
  fiscalYearStart: number
}

export interface Employee {
  id: string
  nameKh: string
  nameEn: string
  gender: 'male' | 'female'
  dateOfBirth: string
  position: string
  department: string
  startDate: string
  phone: string
  email: string
  baseSalary: number
  currency: 'KHR' | 'USD'
  bankAccount?: string
  status: 'active' | 'inactive'
}

export interface TaxSetting {
  id: string
  name: string
  rate: number
  type: 'vat' | 'wht'
  description: string
  isActive: boolean
}

export interface ExchangeRateSetting {
  mode: 'fixed' | 'nbc'
  fixedRate: number
  lastNbcRate?: number
  lastUpdated?: string
}
