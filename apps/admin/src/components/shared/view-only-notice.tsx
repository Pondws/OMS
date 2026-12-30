import { Lock } from "lucide-react"

import { VIEW_ONLY_TEXT } from "@/lib/permissions"

type Props = {
  /** เพิ่งเสียสิทธิ์ระหว่างกรอก */
  hasUnsaved: boolean
}

/** บอกเหตุผลที่แก้ไขไม่ได้ ใช้เหนือฟอร์มที่เปิดดูได้อย่างเดียว */
export function ViewOnlyNotice({ hasUnsaved }: Props) {
  return (
    <div
      role="status"
      className="mb-4 flex items-start gap-3 rounded-md border bg-muted p-4 text-sm"
    >
      <Lock className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div className="space-y-1">
        <p className="font-semibold">{VIEW_ONLY_TEXT}</p>
        <p>
          {hasUnsaved && "สิ่งที่กรอกไว้ยังอยู่ แต่บันทึกไม่ได้ "}
          กรุณาติดต่อแอดมินหากต้องแก้ไข
        </p>
      </div>
    </div>
  )
}
