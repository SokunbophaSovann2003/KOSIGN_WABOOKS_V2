export type Currency = 'KHR' | 'USD'

export interface PaginatedResponse<T> {
  data: T[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

export interface DateRange {
  from: Date | undefined
  to: Date | undefined
}

export interface SelectOption {
  label: string
  value: string
}

export interface ApiError {
  message: string
  code: string
  status: number
}
