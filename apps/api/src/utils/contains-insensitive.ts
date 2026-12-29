import { escapeLike } from "./equals-insensitive"

/** เงื่อนไข "มีข้อความนี้โดยไม่สนตัวพิมพ์" ของ Prisma */
export const containsInsensitive = (value: string) => ({
  contains: escapeLike(value),
  mode: "insensitive" as const,
})
