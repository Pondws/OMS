import { CircleAlert } from "lucide-react"

import { Button } from "@/components/ui/button"

type Props = {
  title?: string
  description?: string
  /** ไม่ส่ง = ลองใหม่ไปก็ไม่ช่วย จึงไม่มีปุ่ม */
  onRetry?: () => void
}

export function ErrorState({
  title = "โหลดข้อมูลไม่สำเร็จ",
  description = "ข้อมูลที่บันทึกไว้ยังอยู่ครบ กรุณาลองอีกครั้ง",
  onRetry,
}: Props) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-3 px-4 py-10 text-center whitespace-normal"
    >
      <CircleAlert className="size-8 text-destructive" aria-hidden />
      <div className="space-y-1">
        <p className="text-base font-semibold text-foreground">{title}</p>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      {onRetry && (
        <Button type="button" variant="outline" onClick={() => onRetry()}>
          ลองอีกครั้ง
        </Button>
      )}
    </div>
  )
}
