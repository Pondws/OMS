export interface PaginationType {
  page?: number
  limit?: number
  dateType?: "createdAt" | "updatedAt"
  startDate?: string
  endDate?: string
}

export interface ListResponse<TItem> {
  data: TItem[]
  meta: { total: number; totalPages: number }
}
