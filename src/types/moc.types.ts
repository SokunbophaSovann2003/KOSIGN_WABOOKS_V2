export interface MoCCompany {
  id: string
  businessNameKh: string
  businessNameEn: string
  address: string
  addressKh: string
  entityType: string
  registeredDate: string
  taxId?: string
  representative?: string
  phone?: string
  // Extended fields — stored on Contact after Apply
  originalEntityId?: string
  companyStatus?: string
  incorporationDate?: string
  reRegistrationDate?: string
  taxRegistrationDate?: string
  annualReturnLastFiled?: string
  businessActivities?: string
  businessObjective?: string
  mainBusinessActivities?: string
  numberOfEmployees?: string
  male?: string
  female?: string
  fetchedAt?: string
}
