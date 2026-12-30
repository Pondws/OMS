import { z } from "zod"

import { Status, UserRole } from "../../../generated/prisma/client"
import { listQuerySchema } from "../../shared/schemas/list-query"
import { textSchema } from "../../shared/schemas/text"

export const getStaffQuerySchema = listQuerySchema.pick({ page: true, limit: true }).extend({
  search: textSchema().max(200).optional(),
  role: z.enum(UserRole).optional(),
  status: z.enum(Status).optional(),
})

export const updateRoleSchema = z.strictObject({ role: z.enum(UserRole) })

export type GetStaff = z.infer<typeof getStaffQuerySchema>
export type UpdateRole = z.infer<typeof updateRoleSchema>
