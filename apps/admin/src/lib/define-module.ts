import { ALERT_TEXT } from "@/lib/options"
import type { Feature } from "@/lib/permissions"
import { AlertTextType } from "@/types/alert-text-type"

type Options = {
  key: string
  path: string
  /** สิทธิ์ที่ใช้เช็กปุ่มของโมดูลนี้ */
  feature: Feature
}

export const defineModule = (name: string, { key, path, feature }: Options) => ({
  name,
  feature,
  queryKey: {
    all: [key] as const,
    lists: [key, "list"] as const,
    list: (params: object) => [key, "list", params] as const,
    detail: (id: string) => [key, "detail", id] as const,
  },
  text: (action: AlertTextType.ActionProps) => `${ALERT_TEXT.action[action]}${name}`,
  path: {
    list: path,
    create: `${path}/new`,
    edit: (id: string) => `${path}/${id}`,
  },
})

export type ModuleConfig = ReturnType<typeof defineModule>
