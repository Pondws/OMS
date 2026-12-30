import { hasPermission, VIEW_ONLY_TEXT, type Feature, type Permissions } from "@/lib/permissions"

import type { StaffType } from "./staff.types"

const FEATURE_TEXT: Record<Feature, string> = {
  product: "สินค้า",
  inventory: "สต็อก",
  staff: "พนักงาน",
  customer: "ลูกค้า",
  order: "ออเดอร์",
  payment: "การเงิน",
}

const LEVEL_TEXT: Record<Permissions[Feature], string> = {
  none: "ไม่เห็น",
  view: "ดู",
  edit: "แก้ไข",
  manage: "จัดการ",
}

/** สิทธิ์ที่ได้และเสียเมื่อเปลี่ยนจาก role หนึ่งไปอีก role */
export function getAccessChanges(current: Permissions, next: Permissions) {
  const changes = { gained: [] as string[], lost: [] as string[] }

  for (const feature of Object.keys(FEATURE_TEXT) as Feature[]) {
    const from = current[feature]
    const to = next[feature]
    if (from === to) continue

    const isGained = from === "none" || hasPermission(next, feature, from)
    changes[isGained ? "gained" : "lost"].push(
      `${FEATURE_TEXT[feature]}: จาก${LEVEL_TEXT[from]} เป็น${LEVEL_TEXT[to]}`,
    )
  }
  return changes
}

/** เหตุผลที่เปลี่ยนตำแหน่งหรือปิดบัญชีนี้ไม่ได้ API ตรวจกฎเดียวกันอีกครั้ง */
export function getLockReason(
  { isLastActiveAdmin }: Pick<StaffType.ListItem, "isLastActiveAdmin">,
  canManage: boolean,
) {
  if (!canManage) return VIEW_ONLY_TEXT
  if (isLastActiveAdmin) return "เป็นแอดมินที่ใช้งานได้คนสุดท้าย"
}
