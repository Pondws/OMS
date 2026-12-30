export type SortDir = "asc" | "desc"

export type Sort<TKey extends string = string> = { sortBy: TKey; sortDir: SortDir }

/** ส่วนของการเรียงใน query ของรายการ ไม่ส่ง = ลำดับเริ่มต้นของ API */
export type SortParams<TKey extends string> = Partial<Sort<TKey>>

/** ค่าจาก URL แก้เองได้ ถ้าไม่รู้จักให้ใช้ลำดับเริ่มต้น */
export const parseSort = <TKey extends string>(
  keys: readonly TKey[],
  { sortBy, sortDir }: Record<string, unknown>,
): Sort<TKey> | undefined => {
  const key = keys.find((item) => item === sortBy)
  if (!key || (sortDir !== "asc" && sortDir !== "desc")) return undefined
  return { sortBy: key, sortDir }
}

/** กดหัวคอลัมน์วนเป็น น้อยไปมาก มากไปน้อย แล้วกลับเป็นลำดับเริ่มต้น */
export const getNextSort = <TKey extends string>(
  current: Sort<TKey> | undefined,
  sortBy: TKey,
): Sort<TKey> | undefined => {
  if (current?.sortBy !== sortBy) return { sortBy, sortDir: "asc" }
  return current.sortDir === "asc" ? { sortBy, sortDir: "desc" } : undefined
}
