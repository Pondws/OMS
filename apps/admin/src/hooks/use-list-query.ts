"use client"

import { useState } from "react"
import { keepPreviousData, useQuery, type QueryKey } from "@tanstack/react-query"
import omitBy from "lodash/omitBy"

import { useTableQuery } from "@/hooks/use-table-query"
import { Helper } from "@/lib/helper-function"
import { ListResponse } from "@/types/pagination-type"

type BaseParams = { page: number; limit: number }

type Options<TItem, TParams extends BaseParams> = {
  defaultValues: TParams
  queryKey: (params: object) => QueryKey
  queryFn: (params: Partial<TParams>) => Promise<ListResponse<TItem>>
  /** คงจำนวนรวมและเลขหน้าไว้ระหว่างโหลดหน้าใหม่ ส่วนแถวยังขึ้น "กำลังโหลด" */
  keepPrevious?: boolean
}

/**
 * โหลดรายการแบบแบ่งหน้า และเก็บตัวกรองไว้ใน URL
 * `tableProps` ส่งต่อให้ `DataTable` ได้เลย ส่วน `setFilters` ใช้กับตัวกรองของแต่ละโมดูล
 */
export function useListQuery<TItem, TParams extends BaseParams>({
  defaultValues,
  queryKey,
  queryFn,
  keepPrevious = false,
}: Options<TItem, TParams>) {
  const { queryValues, updateQuery } = useTableQuery()

  const [values, setValues] = useState<TParams>(() => {
    const initial = { ...defaultValues, ...queryValues }
    return {
      ...initial,
      page: Number(initial.page) || defaultValues.page,
      limit: Number(initial.limit) || defaultValues.limit,
    }
  })
  const params = omitBy(values, Helper.omitEmptyField) as Partial<TParams>

  const { data, isFetching, isError, refetch } = useQuery({
    queryKey: queryKey(params),
    queryFn: () => queryFn(params),
    placeholderData: keepPrevious ? keepPreviousData : undefined,
  })

  const update = (next: Partial<TParams>) => {
    setValues((prev) => ({ ...prev, ...next }))
    updateQuery(next)
  }

  /** เปลี่ยนตัวกรองแล้วกลับไปหน้าแรกเสมอ */
  const setFilters = (filters: Partial<Omit<TParams, "page" | "limit">>) =>
    update({ ...filters, page: 1 } as Partial<TParams>)

  const changePage = (page: number, limit: number) => update({ page, limit } as Partial<TParams>)

  return {
    values,
    setFilters,
    tableProps: {
      data: data?.data ?? [],
      isLoading: isFetching,
      isError,
      onRetry: refetch,
      page: values.page,
      limit: values.limit,
      total: data?.meta?.total ?? 0,
      totalPages: data?.meta?.totalPages ?? 0,
      onPageChange: changePage,
      onLimitChange: (limit: number) => changePage(1, limit),
    },
  }
}
