import { escapeLike } from "./equals-insensitive"

export const containsInsensitive = (value: string) => ({
  contains: escapeLike(value),
  mode: "insensitive" as const,
})
