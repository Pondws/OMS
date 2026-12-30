import { CloudOff } from "lucide-react"

import { Button } from "@/components/ui/button"

type Props = {
  /** ข้อมูลส่วนไหนที่อาจเก่า */
  description: string
  isLoading: boolean
  onRetry: () => void
}

/** โหลดใหม่ไม่ได้แต่ยังแสดงข้อมูลเดิมอยู่ ถ้าไม่บอกจะเข้าใจว่าเป็นข้อมูลล่าสุด */
export function OldDataNotice({ description, isLoading, onRetry }: Props) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-warning bg-warning-soft p-4"
    >
      <div className="flex min-w-0 flex-1 basis-60 items-start gap-3 text-sm">
        <CloudOff className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden />
        <div>
          <p className="font-semibold text-warning">โหลดข้อมูลล่าสุดไม่สำเร็จ</p>
          <p>{description}</p>
        </div>
      </div>
      <Button type="button" variant="outline" disabled={isLoading} onClick={onRetry}>
        {isLoading ? "กำลังโหลด..." : "ลองอีกครั้ง"}
      </Button>
    </div>
  )
}
