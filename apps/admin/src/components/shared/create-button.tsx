"use client"

import { useRouter } from "next/navigation"
import { useId } from "react"
import { Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import { useCan } from "@/hooks/use-me"
import type { ModuleConfig } from "@/lib/define-module"
import { VIEW_ONLY_TEXT } from "@/lib/permissions"

type Props = {
  config: ModuleConfig
  /** อยู่ในตารางที่ยังว่าง ไม่มีสิทธิ์ให้ซ่อนได้ เพราะปุ่มบนหัวหน้าบอกเหตุผลแล้ว */
  inEmptyState?: boolean
  /** ไม่ส่ง = "สร้าง" ตามด้วยชื่อโมดูล */
  label?: string
  /** ไม่ส่ง = ไปหน้าสร้างของโมดูล */
  onClick?: () => void
}

export function CreateButton({ config, inEmptyState = false, label, onClick }: Props) {
  const router = useRouter()
  const reasonId = useId()
  const canCreate = useCan(config.feature, "edit")

  if (!canCreate && inEmptyState) return null

  return (
    <div className="flex flex-wrap items-center justify-end gap-3">
      {!canCreate && (
        <span id={reasonId} className="text-sm text-muted-foreground">
          {VIEW_ONLY_TEXT}
        </span>
      )}
      <Button
        variant={inEmptyState ? "outline" : "default"}
        disabled={!canCreate}
        // ให้ Tab มาถึงและได้ยินเหตุผล
        focusableWhenDisabled
        aria-describedby={canCreate ? undefined : reasonId}
        className="h-auto min-h-9 shrink py-1 whitespace-normal data-disabled:pointer-events-none data-disabled:opacity-50 pointer-coarse:h-auto pointer-coarse:min-h-11"
        onClick={onClick ?? (() => router.push(config.path.create))}
      >
        <Plus />
        {label ?? config.text("create")}
      </Button>
    </div>
  )
}
