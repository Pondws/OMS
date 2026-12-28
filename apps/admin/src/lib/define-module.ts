import { ALERT_TEXT } from "@/lib/options"
import { AlertTextType } from "@/types/alert-text-type"

export const defineModule = (name: string, { key, path }: { key: string; path: string }) => ({
  name,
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
