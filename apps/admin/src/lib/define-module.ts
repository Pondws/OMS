import { ALERT_TEXT } from "@/lib/options"
import { AlertTextType } from "@/types/alert-text-type"

export const defineModule = (name: string, path: string) => ({
  name,
  queryKey: {
    all: [path] as const,
    lists: [path, "list"] as const,
    list: (params: object) => [path, "list", params] as const,
    detail: (id: string) => [path, "detail", id] as const,
  },
  text: (action: AlertTextType.ActionProps) => `${ALERT_TEXT.action[action]}${name}`,
  path: {
    list: `/${path}`,
    create: `/${path}/create`,
    edit: (id: string) => `/${path}/edit/${id}`,
  },
})

export type ModuleConfig = ReturnType<typeof defineModule>
