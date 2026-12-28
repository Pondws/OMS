type BaseParams = { page: number; limit: number }

/** รวมค่าจาก URL กับค่าเริ่มต้น ถ้า `page` หรือ `limit` ไม่ใช่ตัวเลขจะใช้ค่าเริ่มต้น */
export function parseListParams<TParams extends BaseParams>(
  defaultValues: TParams,
  queryValues: Record<string, unknown>,
): TParams {
  const merged = { ...defaultValues, ...queryValues }

  return {
    ...merged,
    page: Number(merged.page) || defaultValues.page,
    limit: Number(merged.limit) || defaultValues.limit,
  }
}
