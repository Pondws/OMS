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
import { parseSort, type Sort, type SortParams } from "@/lib/list-sort"
import { isShowingOldData } from "@/lib/old-data"
import { parseListParams } from "@/lib/parse-list-params"
import { ListResponse } from "@/types/pagination-type"

type BaseParams = { page: number; limit: number }

type Options<
  TResponse extends ListResponse<unknown>,
  TParams extends BaseParams,
  TKey extends QueryKey,
  TSort extends string,
> = {
  defaultValues: TParams
  /** `list` ของ `<module>.queries.ts` */
  query: (
    params: Partial<TParams> & SortParams<TSort>,
  ) => UseQueryOptions<TResponse, Error, TResponse, TKey>
  /** คอลัมน์ที่เรียงได้ ต้องตรงกับ `sortBy` ของ API และ id ของคอลัมน์ */
  sortKeys?: readonly TSort[]
  /**
   * แสดงแถวเดิมไว้ระหว่างโหลดหน้าใหม่ ห้ามห่อตารางด้วย `memo`
   * เพราะ React จะสร้างตารางใหม่ทุกครั้งที่ Next.js ส่งหน้าใหม่ แถวเดิมจึงหาย
   */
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
  TSort extends string = never,
>({
  defaultValues,
  query,
  sortKeys = [],
  keepPrevious = false,
  normalize = (values) => values,
}: Options<TResponse, TParams, TKey, TSort>) {
  const { queryValues, updateQuery } = useTableQuery()
  const { sortBy, sortDir, ...filterValues } = queryValues

  // แยกจากตัวกรอง เพราะการเรียงไม่ได้ซ่อนรายการ ล้างตัวกรองแล้วจึงยังเรียงแบบเดิม
  const sort = parseSort(sortKeys, { sortBy, sortDir })
  const values = normalize(parseListParams(defaultValues, filterValues))
  const params = { ...(omitBy(values, Helper.omitEmptyField) as Partial<TParams>), ...sort }

  const result = useQuery({
    ...query(params),
    placeholderData: keepPrevious ? keepPreviousData : undefined,
  })

  const { data, isFetching, isError, isPlaceholderData, refetch } = result

  /** เปลี่ยนตัวกรองแล้วกลับไปหน้าแรกเสมอ */
  const setFilters = (filters: Partial<Omit<TParams, "page" | "limit">>) =>
    updateQuery({ ...filters, page: 1 })

  const changeSort = (next: Sort | undefined) =>
    updateQuery({ sortBy: next?.sortBy, sortDir: next?.sortDir, page: 1 })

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
      sort: { keys: sortKeys, value: sort, onChange: changeSort },
    },
  }
}
