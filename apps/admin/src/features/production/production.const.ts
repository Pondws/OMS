import { defineModule } from "@/lib/define-module"
import { MODULE_PAGES } from "@/lib/module-pages"

import type { ProductionType } from "./production.types"

export const PRODUCTION = defineModule(MODULE_PAGES.production.name, {
  key: "production",
  path: MODULE_PAGES.production.path,
  feature: MODULE_PAGES.production.feature,
})

export const getTicketPath = (id: string) => `${PRODUCTION.path.list}/${id}`

export const getTicketPrintPath = (id: string) => `${getTicketPath(id)}/print`

export const VIEW_TEXT: Record<ProductionType.View, string> = {
  today: "วันนี้",
  week: "7 วัน",
  all: "ทั้งหมด",
}

export const STEP_TEXT: Record<ProductionType.StepTo, string> = {
  IN_PRODUCTION: "เริ่มผลิต",
  READY: "ทำเสร็จ",
}

/** ครัวใช้บนแท็บเล็ตด้วยมือที่เปื้อนแป้ง ปุ่มจึงสูงกว่าหน้าอื่น */
export const LARGE_BUTTON = "min-h-12 px-4"
