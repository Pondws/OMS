import { ALERT_TEXT } from "@/lib/options"
import { AlertTextType } from "@/types/alert-text-type"

const NAME = "ตัวเลือกสินค้า"
const PATH = "product-variant" // URL ของหน้าเว็บยังใช้ชื่อเดิม

export const VARIANT_ATTRIBUTE = {
  name: NAME,
  queryKey: {
    all: [PATH] as const,
    list: (params: object) => [PATH, "list", params] as const,
    detail: (id: string) => [PATH, "detail", id] as const,
  },
  text: (action: AlertTextType.ActionProps, status?: AlertTextType.StatusProps) =>
    `${ALERT_TEXT.action[action]}${NAME}${status ? ALERT_TEXT.status[status] : ""}`,
  path: (action?: AlertTextType.PathProps) => (action ? `/${PATH}/${action}` : `/${PATH}`),
  detailPath: (id: string) => `/${PATH}/${id}`,
}
