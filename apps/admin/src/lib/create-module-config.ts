import { ALERT_TEXT } from "@/lib/options"
import { AlertTextType } from "@/types/alert-text-type"

/** ชื่อ ข้อความ URL และ query key ของโมดูล โดย path ใช้เป็นทั้ง URL และ query key */
export const createModuleConfig = (name: string, path: string) => ({
  name,
  queryKey: {
    all: [path] as const,
    list: (params: object) => [path, "list", params] as const,
    detail: (id: string) => [path, "detail", id] as const,
  },
  text: (action: AlertTextType.ActionProps, status?: AlertTextType.StatusProps) =>
    `${ALERT_TEXT.action[action]}${name}${status ? ALERT_TEXT.status[status] : ""}`,
  path: (action?: AlertTextType.PathProps) => (action ? `/${path}/${action}` : `/${path}`),
})

export type ModuleConfig = ReturnType<typeof createModuleConfig>
