import { z } from "zod"

import type { SortColumns } from "../../utils/sorting"

/** รับเฉพาะ `sortBy` ที่มีใน columns ไม่ส่ง = เรียงแบบเริ่มต้นของรายการนั้น */
export const sortQuery = <TKey extends string>(columns: SortColumns<TKey>) => ({
  sortBy: z.enum(Object.keys(columns) as TKey[]).optional(),
  sortDir: z.enum(["asc", "desc"]).default("asc"),
})
