import { UserRole } from "../generated/prisma/client"

/** เรียงจากน้อยไปมาก แต่ละระดับรวมระดับก่อนหน้า */
const PERMISSION_LEVELS = ["none", "view", "edit", "manage"] as const

export type PermissionLevel = (typeof PERMISSION_LEVELS)[number]
export type Feature =
  "product" | "inventory" | "staff" | "customer" | "order" | "payment" | "production" | "report"

export const ROLE_PERMISSIONS: Record<UserRole, Record<Feature, PermissionLevel>> = {
  ADMIN: {
    product: "manage",
    inventory: "manage",
    staff: "manage",
    customer: "manage",
    order: "manage",
    payment: "manage",
    production: "manage",
    report: "manage",
  },
  MANAGER: {
    product: "manage",
    inventory: "manage",
    staff: "view",
    customer: "manage",
    order: "manage",
    payment: "manage",
    production: "manage",
    report: "manage",
  },
  STAFF: {
    product: "view",
    inventory: "view",
    staff: "none",
    customer: "edit",
    order: "edit",
    payment: "edit",
    production: "view",
    report: "none",
  },
  KITCHEN: {
    product: "view",
    inventory: "edit",
    staff: "none",
    customer: "none",
    order: "none",
    payment: "none",
    production: "edit",
    report: "none",
  },
}

export const hasPermission = (role: UserRole, feature: Feature, required: PermissionLevel) =>
  PERMISSION_LEVELS.indexOf(ROLE_PERMISSIONS[role][feature]) >= PERMISSION_LEVELS.indexOf(required)
