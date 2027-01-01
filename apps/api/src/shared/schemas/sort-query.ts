import { z } from "zod"

import { SORT_DIRS, type Sort, type SortColumns } from "../../utils/sorting"

const splitList = z.string().transform((value) => value.split(","))

/**
 * `sortBy=status,total&sortDir=asc,desc` จับคู่ตามตำแหน่ง ตัวแรกมีผลก่อน
 * รับเฉพาะ `sortBy` ที่มีใน columns ไม่ส่ง = เรียงแบบเริ่มต้นของรายการนั้น
 */
export const sortQuery = <TKey extends string>(columns: SortColumns<TKey>) =>
  z
    .object({
      sortBy: splitList
        .pipe(z.array(z.enum(Object.keys(columns) as TKey[])))
        .refine((keys) => new Set(keys).size === keys.length, "เรียงคอลัมน์เดียวกันซ้ำไม่ได้")
        .optional(),
      /** ไม่ส่ง = น้อยไปมากทุกคอลัมน์ */
      sortDir: splitList.pipe(z.array(z.enum(SORT_DIRS))).optional(),
    })
    .refine(({ sortBy, sortDir }) => !sortBy || !sortDir || sortBy.length === sortDir.length, {
      path: ["sortDir"],
      message: "ต้องส่งทิศให้ครบทุกคอลัมน์",
    })
    .transform(({ sortBy = [], sortDir }): { sort: Sort<TKey>[] } => ({
      sort: sortBy.map((key, index) => ({ sortBy: key, sortDir: sortDir?.[index] ?? "asc" })),
    }))
