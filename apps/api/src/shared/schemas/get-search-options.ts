import { z } from "zod"

import { textSchema } from "./text"

export const getSearchOptionsSchema = z.object({
  search: textSchema().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(10),
})

export type GetSearchOptions = z.infer<typeof getSearchOptionsSchema>
