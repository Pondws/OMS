import { SearchX } from "lucide-react"

import { BackButton } from "@/components/shared/back-button"
import { EmptyState } from "@/components/shared/empty-state"
import type { ModuleConfig } from "@/lib/define-module"

export function RecordNotFound({ config }: { config: ModuleConfig }) {
  return (
    <EmptyState
      icon={SearchX}
      title={`ไม่พบ${config.name}นี้`}
      description="ลิงก์อาจไม่ถูกต้อง หรือรายการนี้ถูกลบไปแล้ว"
      action={<BackButton href={config.path.list} />}
    />
  )
}
