import { useEffect, useRef, type ReactNode, type RefObject } from "react"

import { Button } from "@/components/ui/button"

type Props = {
  message: string
  isLoading: boolean
  onReload: () => void
  /** ปิดเมื่อกล่องขึ้นเองระหว่างที่ผู้ใช้กำลังกรอก */
  shouldFocus?: boolean
  /** ข้อความหรือลิงก์เพิ่มเติม */
  children?: ReactNode
  /** ใช้เมื่อผู้เรียกต้องย้ายโฟกัสมาที่กล่องนี้เอง */
  ref?: RefObject<HTMLDivElement | null>
}

/** บันทึกไม่ได้เพราะข้อมูลชนกับของที่บันทึกไปแล้ว ค่าที่กรอกยังอยู่จนกว่าจะกดโหลดใหม่ */
export function ConflictNotice({
  message,
  isLoading,
  onReload,
  shouldFocus = true,
  children,
  ref: outerRef,
}: Props) {
  const ownRef = useRef<HTMLDivElement>(null)
  const ref = outerRef ?? ownRef

  // บนมือถือปุ่มบันทึกอยู่ล่างจอ ถ้าไม่ย้ายโฟกัสมาจะไม่เห็นว่าบันทึกไม่สำเร็จ
  useEffect(() => {
    if (shouldFocus) ref.current?.focus()
  }, [ref, shouldFocus])

  return (
    <div
      ref={ref}
      role="alert"
      tabIndex={-1}
      className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-destructive bg-destructive-soft p-4 outline-none"
    >
      <div className="min-w-0 flex-1 basis-60 space-y-1 text-sm">
        <p className="font-semibold text-destructive">{message}</p>
        <p>สิ่งที่กรอกไว้ยังอยู่ แต่จะถูกแทนที่ถ้าโหลดข้อมูลล่าสุด</p>
        {children}
      </div>
      <Button type="button" variant="outline" disabled={isLoading} onClick={onReload}>
        {isLoading ? "กำลังโหลด..." : "โหลดข้อมูลล่าสุด"}
      </Button>
    </div>
  )
}
