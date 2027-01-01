import uniqBy from "lodash/uniqBy"

export type SortDir = "asc" | "desc"

export type Sort<TKey extends string = string> = { sortBy: TKey; sortDir: SortDir }

/** ส่วนของการเรียงใน query ของรายการ ตัวแรกมีผลก่อน ไม่มีหรือว่าง = ลำดับเริ่มต้นของ API */
export type SortParams<TKey extends string> = { sort?: Sort<TKey>[] }

const splitList = (value: unknown) => (typeof value === "string" ? value.split(",") : [])

/** ค่าจาก URL แก้เองได้ จึงเก็บเฉพาะที่ API รับ ไม่มีทิศ = น้อยไปมากเหมือน API */
export const parseSort = <TKey extends string>(
  keys: readonly TKey[],
  { sortBy, sortDir }: Record<string, unknown>,
): Sort<TKey>[] => {
  const dirs = splitList(sortDir)
  const sort = splitList(sortBy).flatMap((item, index) => {
    const key = keys.find((value) => value === item)
    const dir = dirs[index] || "asc"
    return key && (dir === "asc" || dir === "desc") ? [{ sortBy: key, sortDir: dir } as const] : []
  })
  return uniqBy(sort, "sortBy")
}

/** รูปแบบที่ใช้ทั้งใน URL และคำขอของ API */
export const toSortQuery = (sort: Sort[]) => ({
  sortBy: sort.map(({ sortBy }) => sortBy).join(",") || undefined,
  sortDir: sort.map(({ sortDir }) => sortDir).join(",") || undefined,
})

export const toQueryParams = <TParams extends SortParams<string>>({
  sort = [],
  ...params
}: TParams) => ({ ...params, ...toSortQuery(sort) })

/**
 * กดหัวคอลัมน์วนเป็น น้อยไปมาก มากไปน้อย แล้วเลิกเรียง
 * `isAdding` คงคอลัมน์อื่นไว้ ถ้าไม่ใช่ จะเหลือคอลัมน์ที่กดคอลัมน์เดียว
 */
export const getNextSort = <TKey extends string>(
  current: Sort<TKey>[],
  sortBy: TKey,
  isAdding = false,
): Sort<TKey>[] => {
  const levels = isAdding || current.length === 1 ? current : []
  const active = levels.find((level) => level.sortBy === sortBy)

  if (!active) return [...(isAdding ? levels : []), { sortBy, sortDir: "asc" }]
  if (active.sortDir === "desc") return levels.filter((level) => level !== active)
  return levels.map((level) => (level === active ? { sortBy, sortDir: "desc" } : level))
}
