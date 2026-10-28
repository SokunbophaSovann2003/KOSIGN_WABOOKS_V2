export interface Category {
  id: string
  name: string
  color?: string
  contactCount: number
  isDefault?: boolean
  createdAt: string
  updatedAt: string
}

export interface ContactCategory {
  contactId: string
  categoryId: string
}
