/** Prisma แปลงการเทียบแบบไม่สนตัวพิมพ์เป็น `ILIKE` ถ้าไม่ escape `%` `_` และ `\` จะไปตรงกับอักขระอื่น */
export const escapeLike = (value: string) => value.replace(/[\\%_]/g, "\\$&")

export const equalsInsensitive = (value: string) => ({
  equals: escapeLike(value),
  mode: "insensitive" as const,
})
