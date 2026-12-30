import { z } from "zod"

import { findActiveUrl } from "./find-active-url"
import { MODULE_PAGES } from "./module-pages"

/** เรียงจากน้อยไปมาก แต่ละระดับรวมระดับก่อนหน้า ต้องตรงกับ permissions.ts ของ API */
const PERMISSION_LEVELS = ["none", "view", "edit", "manage"] as const

export const VIEW_ONLY_TEXT = "คุณมีสิทธิ์ดูอย่างเดียว"
export const NO_DELETE_TEXT = "คุณไม่มีสิทธิ์ลบ"

const level = z.enum(PERMISSION_LEVELS)

export const permissionsSchema = z.object({
  product: level,
  inventory: level,
  staff: level,
  customer: level,
  order: level,
  payment: level,
})

export type Permissions = z.infer<typeof permissionsSchema>
export type Feature = keyof Permissions
export type RequiredLevel = Exclude<z.infer<typeof level>, "none">

export const hasPermission = (
  permissions: Permissions | undefined,
  feature: Feature,
  required: RequiredLevel,
) =>
  !!permissions &&
  PERMISSION_LEVELS.indexOf(permissions[feature]) >= PERMISSION_LEVELS.indexOf(required)

/** สิทธิ์ขั้นต่ำที่ต้องมีเพื่อเปิดหน้านี้ */
export function getPageAccess(pathname: string) {
  const pages = Object.values(MODULE_PAGES)
  const path = findActiveUrl(
    pages.map((page) => page.path),
    pathname,
  )
  const page = pages.find((item) => item.path === path)
  if (!page) return undefined

  const level: RequiredLevel = pathname === `${page.path}/new` ? "edit" : "view"
  return { feature: page.feature, level, page }
}
