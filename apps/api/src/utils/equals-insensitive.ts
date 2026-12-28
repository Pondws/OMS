/**
 * เงื่อนไข "เท่ากันโดยไม่สนตัวพิมพ์" ของ Prisma
 * Prisma แปลงเป็น `ILIKE` จึงต้อง escape `%` `_` และ `\` ไม่งั้นจะไปตรงกับอักขระอื่น
 */
export const equalsInsensitive = (value: string) => ({
  equals: value.replace(/[\\%_]/g, "\\$&"),
  mode: "insensitive" as const,
})
