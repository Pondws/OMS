import { VIEW_TEXT } from "./production.const"
import { PRODUCTION_VIEWS } from "./production.response"
import type { ProductionType } from "./production.types"

type Params = ProductionType.ListParams

/** ค่าใน URL แก้เองได้ จึงคืนเฉพาะค่าที่ API รับ */
export const parseProductionParams = (query: Record<string, unknown>): Params => ({
  view: PRODUCTION_VIEWS.find((view) => view === query.view) ?? "today",
  customOnly: query.customOnly === "true",
})

/** ค่าเริ่มต้นไม่ใส่ใน URL */
export const toProductionQuery = ({ view, customOnly }: Params) => ({
  view: view === "today" ? undefined : view,
  customOnly: customOnly ? "true" : undefined,
})

type EmptyText = { title: string; action?: { label: string; params: Params } }

const PERIOD_TEXT: Record<Params["view"], string> = {
  today: "วันนี้",
  week: "7 วันนี้",
  all: "ตอนนี้",
}

export const getEmptyText = ({ view, customOnly }: Params): EmptyText => {
  const period = PERIOD_TEXT[view]
  if (customOnly) {
    return {
      title: `${period}ไม่มีเค้กสั่งทำ`,
      action: { label: "ดูงานทุกแบบ", params: { view, customOnly: false } },
    }
  }
  const next = PRODUCTION_VIEWS[PRODUCTION_VIEWS.indexOf(view) + 1]
  return {
    title: `${period}ไม่มีงานผลิต`,
    action: next && { label: `ดู ${VIEW_TEXT[next]}`, params: { view: next, customOnly } },
  }
}
