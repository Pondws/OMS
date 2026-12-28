import { z } from "zod"

export const updateStatusSchema = z.strictObject({ status: z.enum(["ACTIVE", "INACTIVE"]) })

export type UpdateStatus = z.infer<typeof updateStatusSchema>
