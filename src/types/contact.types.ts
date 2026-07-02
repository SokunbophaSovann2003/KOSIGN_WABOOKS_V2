import type { MoCCompany } from './moc.types'

export type SupplierType = 'taxable_person' | 'non_taxable' | 'overseas_company'

export interface ContactEmployee {
  name: string
  phone: { code: string; number: string }
  email: string
  remarks: string
  inChargeOfBilling: boolean
}

export interface Contact {
  id: string
  companyNameKh: string
  companyNameEn: string
  displayName: string
  typeOfSupplier: SupplierType
  representative: { nameKh: string; nameEn: string }
  tel: { code: string; number: string }
  address: { line1: string; line2?: string; city: string; country: string }
  categories: string[]
  accountInfo: { accountId: string; accountNo: string }
  currency: 'KHR' | 'USD'
  taxId?: string
  memo?: string
  email?: string
  picName?: string
  picPhone?: string
  employeeInfo: ContactEmployee[]
  registeredDate: string
  lastUpdate: string
  status: 'active' | 'inactive'
  isDeleted?: boolean
  deletedAt?: string
  totalReceivable: number
  totalPayable: number
  mocBusinessInfo?: MoCCompany
}
