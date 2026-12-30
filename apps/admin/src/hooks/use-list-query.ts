"use client"

import {
  keepPreviousData,
  useQuery,
  type QueryKey,
  type UseQueryOptions,
} from "@tanstack/react-query"
import omitBy from "lodash/omitBy"

import { useTableQuery } from "@/hooks/use-table-query"
import { Helper } from "@/lib/helper-function"
import { clearedFilters, hasActiveFilters } from "@/lib/list-filters"
import { isShowingOldData } from "@/lib/old-data"
import { parseListParams } from "@/lib/parse-list-params"
import { ListResponse } from "@/types/pagination-type"

type BaseParams = { page: number; limit: number }

type Options<
  TResponse extends ListResponse<unknown>,
  TParams extends BaseParams,
  TKey extends QueryKey,
> = {
  defaultValues: TParams
  /** `list` ของ `<module>.queries.ts` */
  query: (params: Partial<TParams>) => UseQueryOptions<TResponse, Error, TResponse, TKey>
  /** แสดงแถวเดิมไว้ระหว่างโหลดหน้าใหม่ ใช้ได้เมื่อตารางไม่ได้ห่อด้วย `memo` */
  keepPrevious?: boolean
  /** ปรับค่าจาก URL ก่อนใช้ เช่น ตัดตัวกรองที่ API ไม่รู้จัก */
  normalize?: (values: TParams) => TParams
}

/**
 * โหลดรายการแบบแบ่งหน้า โดยอ่านเลขหน้าและตัวกรองจาก URL ที่เดียว
 * `tableProps` ส่งต่อให้ `DataTable` ได้เลย ส่วน `setFilters` ใช้กับตัวกรองของแต่ละโมดูล
 */
export function useListQuery<
  TResponse extends ListResponse<unknown>,
  TParams extends BaseParams,
  TKey extends QueryKey,
>({
  defaultValues,
  query,
  keepPrevious = false,
  normalize = (values) => values,
}: Options<TResponse, TParams, TKey>) {
  const { queryValues, updateQuery } = useTableQuery()

  const values = normalize(parseListParams(defaultValues, queryValues))
  const params = omitBy(values, Helper.omitEmptyField) as Partial<TParams>

  const result = useQuery({
    ...query(params),
    placeholderData: keepPrevious ? keepPreviousData : undefined,
  })

  const { data, isFetching, isError, isPlaceholderData, refetch } = result

  /** เปลี่ยนตัวกรองแล้วกลับไปหน้าแรกเสมอ */
  const setFilters = (filters: Partial<Omit<TParams, "page" | "limit">>) =>
    updateQuery({ ...filters, page: 1 })

  const changePage = (page: number, limit: number) => updateQuery({ page, limit })

  return {
    values,
    setFilters,
    /** คำตอบทั้งก้อน สำหรับหน้าที่ API ส่งข้อมูลอื่นมากับรายการ */
    response: data,
    /** คำตอบยังเป็นของหน้าหรือตัวกรองก่อนหน้า */
    isPlaceholderData,
    /** มีข้อมูลแสดงอยู่ แต่โหลดใหม่ไม่ได้ */
    isOldData: !!data && isShowingOldData(result),
    tableProps: {
      data: (data?.data ?? []) as TResponse["data"],
      isLoading: isFetching,
      isError,
      onRetry: refetch,
      isFiltered: hasActiveFilters(defaultValues, values),
      onClearFilters: () => updateQuery({ ...clearedFilters(defaultValues), page: 1 }),
      page: values.page,
      limit: values.limit,
      total: data?.meta?.total ?? 0,
      totalPages: data?.meta?.totalPages ?? 0,
      onPageChange: changePage,
      onLimitChange: (limit: number) => changePage(1, limit),
    },
  }
}
