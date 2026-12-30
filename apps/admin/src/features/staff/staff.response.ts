import { z } from "zod"

import { permissionsSchema } from "@/lib/permissions"

export const roleSchema = z.enum(["ADMIN", "MANAGER", "STAFF", "KITCHEN"])

const listItem = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  role: roleSchema,
  status: z.enum(["ACTIVE", "INACTIVE"]),
  createdAt: z.iso.datetime(),
  isLastActiveAdmin: z.boolean(),
})

export const staffListResponse = z.object({
  data: z.array(listItem),
  meta: z.object({ total: z.number(), totalPages: z.number() }),
  rolePermissions: z.record(roleSchema, permissionsSchema),
})

export type RoleResponse = z.infer<typeof roleSchema>
export type ListItemResponse = z.infer<typeof listItem>
export type RolePermissionsResponse = z.infer<typeof staffListResponse>["rolePermissions"]
