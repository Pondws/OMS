import { defineModule } from "@/lib/define-module"
import { MODULE_PAGES } from "@/lib/module-pages"
import { STATUS } from "@/lib/options"

import type { StaffType } from "./staff.types"

export const STAFF = defineModule(MODULE_PAGES.staff.name, {
  key: "staff",
  path: MODULE_PAGES.staff.path,
  feature: MODULE_PAGES.staff.feature,
})

// ต้องตรงกับ staff.schema.ts ของ API
export const MAX_SEARCH_LENGTH = 200

export const ROLE_TEXT: Record<StaffType.Role, string> = {
  ADMIN: "แอดมิน",
  MANAGER: "ผู้จัดการ",
  STAFF: "พนักงาน",
  KITCHEN: "ครัว",
}

export const ROLE_OPTIONS = Object.entries(ROLE_TEXT).map(([value, label]) => ({ value, label }))
export const ROLE_FILTER = [{ label: "ทุกบทบาท", value: "" }, ...ROLE_OPTIONS]
export const STATUS_FILTER = [{ label: "ทุกสถานะ", value: "" }, ...STATUS]
