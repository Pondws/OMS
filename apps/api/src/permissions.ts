import { UserRole } from "../generated/prisma/client"

/** เรียงจากน้อยไปมาก แต่ละระดับรวมระดับก่อนหน้า */
const PERMISSION_LEVELS = ["none", "view", "edit", "manage"] as const

export type PermissionLevel = (typeof PERMISSION_LEVELS)[number]
export type Feature = "product" | "inventory" | "staff"

export const ROLE_PERMISSIONS: Record<UserRole, Record<Feature, PermissionLevel>> = {
  ADMIN: { product: "manage", inventory: "manage", staff: "manage" },
  MANAGER: { product: "manage", inventory: "manage", staff: "view" },
  STAFF: { product: "view", inventory: "view", staff: "none" },
  KITCHEN: { product: "view", inventory: "edit", staff: "none" },
}

export const hasPermission = (role: UserRole, feature: Feature, required: PermissionLevel) =>
  PERMISSION_LEVELS.indexOf(ROLE_PERMISSIONS[role][feature]) >= PERMISSION_LEVELS.indexOf(required)
