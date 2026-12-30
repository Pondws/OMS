"use client"

import type { ReactNode } from "react"

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { useIsMobile } from "@/hooks/use-mobile"
import { cn } from "@/lib/utils"

const SIZES = {
  sm: "sm:max-w-sm",
  md: "sm:max-w-md",
  lg: "sm:max-w-lg",
  xl: "sm:max-w-xl",
}

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void

  /** ชื่อของแผง ต้องมีเสมอ โปรแกรมอ่านหน้าจอใช้บอกว่าแผงนี้คืออะไร */
  title: ReactNode
  description?: ReactNode
  /** ด้านซ้ายของส่วนหัว เช่น รูปสินค้า */
  media?: ReactNode
  /** ใต้ title เช่น ป้ายสถานะ */
  meta?: ReactNode

  children: ReactNode
  /** ติดด้านล่าง ไม่เลื่อนตามเนื้อหา เช่น ปุ่มบันทึก */
  footer?: ReactNode

  side?: "right" | "left"
  size?: keyof typeof SIZES
  /** false = กดส่วนอื่นของหน้าได้ระหว่างที่แผงเปิดอยู่ และไม่มีพื้นหลังสีเทา (ไม่มีผลบนมือถือ) */
  modal?: boolean
  /** false = กดนอกแผงแล้วไม่ปิด (ใช้คู่กับ modal={false} เวลากดแถวอื่นในตารางแล้วอยากให้แผงเปลี่ยนตาม) */
  closeOnOutsideClick?: boolean
  /** ไม่ใส่ = กลับไปที่ปุ่มที่เปิดแผง */
  getReturnFocus?: () => HTMLElement | null
  className?: string
}

export function SideSheet({
  open,
  onOpenChange,
  title,
  description,
  media,
  meta,
  children,
  footer,
  side = "right",
  size = "md",
  modal = true,
  closeOnOutsideClick = true,
  getReturnFocus,
  className,
}: Props) {
  // บนมือถือแผงคลุมทั้งจอ โฟกัสต้องไม่หลุดไปหน้าที่มองไม่เห็น
  const isModal = useIsMobile() || modal

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      modal={isModal}
      disablePointerDismissal={!closeOnOutsideClick}
    >
      <SheetContent
        side={side}
        finalFocus={getReturnFocus}
        className={cn(
          "flex w-full flex-col gap-0 p-0 max-md:w-full! max-md:max-w-none! max-md:border-0!",
          SIZES[size],
          className,
        )}
        // พื้นหลังคลุมทั้งจอ ถ้าไม่ซ่อนจะกดส่วนอื่นของหน้าไม่ได้
        showOverlay={isModal}
      >
        <SheetHeader className="flex-row items-start gap-3 space-y-0 border-b p-5 pr-12 text-left">
          {media && <div className="shrink-0">{media}</div>}
          <div className="min-w-0 flex-1 space-y-1">
            <SheetTitle className="text-base leading-snug">{title}</SheetTitle>
            {description && <SheetDescription>{description}</SheetDescription>}
            {meta && <div className="flex flex-wrap items-center gap-2">{meta}</div>}
          </div>
        </SheetHeader>

        {/* เผื่อระยะให้ปุ่มที่ติดด้านล่างบนมือถือ ไม่ให้บังช่องที่โฟกัส */}
        <div className="min-h-0 flex-1 overflow-y-auto p-5 max-md:scroll-pb-22">{children}</div>

        {footer && <SheetFooter className="border-t p-4">{footer}</SheetFooter>}
      </SheetContent>
    </Sheet>
  )
}
