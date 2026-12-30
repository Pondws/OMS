"use client"

import {
  createContext,
  useContext,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type FocusEvent,
  type ReactNode,
  type RefObject,
} from "react"

import { LeaveDialog } from "@/components/shared/leave-dialog"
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

type SheetGuard = {
  /** มีสิ่งที่กรอกไว้และจะหายเมื่อปิด */
  isDirty: boolean
  /** กำลังบันทึกหรืออัปโหลด */
  isBusy: boolean
}

const NO_GUARD: SheetGuard = { isDirty: false, isBusy: false }

const SheetGuardContext = createContext<RefObject<SheetGuard> | null>(null)

/** เรียกจากฟอร์มใน `SideSheet` กรอกค้างไว้แผงจะถามก่อนปิด และปิดไม่ได้ระหว่างกำลังบันทึก */
export function useSheetGuard({ isDirty, isBusy }: SheetGuard) {
  const guardRef = useContext(SheetGuardContext)

  useEffect(() => {
    if (!guardRef) return
    guardRef.current = { isDirty, isBusy }
    return () => {
      guardRef.current = NO_GUARD
    }
  }, [guardRef, isDirty, isBusy])
}

/** ชั้นที่ลอยอยู่เหนือหน้า รวมถึงแผงเอง กดแล้วไม่นับว่ากดนอกแผง */
const FLOATING = "[data-base-ui-portal], [data-sonner-toaster]"

/** ไอคอน SVG ไม่มี `click()` */
const toClickable = (element: Element | null): HTMLElement | null =>
  element instanceof HTMLElement || !element ? element : toClickable(element.parentElement)

type OutsideOptions = {
  isActive: boolean
  switchOn?: string
  guardRef: RefObject<SheetGuard>
  /** `replay` = ทำสิ่งที่กดไว้ต่อหลังเลือกไม่บันทึก */
  onAsk: (replay: () => void) => void
  onClose: () => void
}

/**
 * แผงที่ไม่ได้คลุมหน้าไม่ใช้การปิดของ Base UI เพราะจะปิดเมื่อโฟกัสออกนอกแผงด้วย
 * และปิดก่อนแถวที่กดจะได้เปลี่ยนแผง
 */
function useOutsideClick({ isActive, switchOn, guardRef, onAsk, onClose }: OutsideOptions) {
  const hasPressedOutsideRef = useRef(false)

  const handlePress = useEffectEvent((event: Event) => {
    hasPressedOutsideRef.current =
      event.target instanceof Element && !event.target.closest(FLOATING)
  })

  const handleAction = useEffectEvent((event: MouseEvent | KeyboardEvent) => {
    const target = event.target
    if (!(target instanceof Element) || target.closest(FLOATING)) return
    const isSwitch = !!switchOn && !!target.closest(switchOn)

    if (event instanceof KeyboardEvent) {
      if (!isSwitch || (event.key !== "Enter" && event.key !== " ")) return
    } else {
      // ลากเลือกข้อความจากในแผงออกมาก็ได้ click และ click() ในโค้ดไม่ใช่การกดของผู้ใช้
      if (!hasPressedOutsideRef.current || event.button !== 0) return
      hasPressedOutsideRef.current = false
    }

    const { isDirty, isBusy } = guardRef.current
    if (isBusy ? isSwitch : isDirty) {
      event.preventDefault()
      event.stopPropagation()
    }
    if (isBusy) return
    if (isDirty) {
      onAsk(() => {
        if (!isSwitch || !target.isConnected) onClose()
        toClickable(target)?.click()
      })
    } else if (!isSwitch) {
      onClose()
    }
  })

  useEffect(() => {
    if (!isActive) return
    const onPress = (event: Event) => handlePress(event)
    const onAction = (event: MouseEvent | KeyboardEvent) => handleAction(event)
    // ขา capture เพื่อถามได้ก่อนที่ลิงก์หรือแถวจะทำงาน
    document.addEventListener("pointerdown", onPress, true)
    document.addEventListener("click", onAction, true)
    document.addEventListener("keydown", onAction, true)
    return () => {
      document.removeEventListener("pointerdown", onPress, true)
      document.removeEventListener("click", onAction, true)
      document.removeEventListener("keydown", onAction, true)
    }
  }, [isActive])
}

type Props = {
  open: boolean
  /** ผู้ใช้ปิดแผง หลังยืนยันแล้วถ้ากรอกค้างไว้ (ดู `useSheetGuard`) */
  onClose: () => void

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
  /** ใช้กับ modal={false}: selector ของสิ่งที่กดแล้วเปลี่ยนเนื้อหาในแผงแทนการปิด เช่น แถวของตาราง */
  switchOn?: string
  /** ไม่ใส่ = กลับไปที่ปุ่มที่เปิดแผง */
  getReturnFocus?: () => HTMLElement | null
  className?: string
}

export function SideSheet({
  open,
  onClose,
  title,
  description,
  media,
  meta,
  children,
  footer,
  side = "right",
  size = "md",
  modal = true,
  switchOn,
  getReturnFocus,
  className,
}: Props) {
  // บนมือถือแผงคลุมทั้งจอ โฟกัสต้องไม่หลุดไปหน้าที่มองไม่เห็น
  const isModal = useIsMobile() || modal
  const guardRef = useRef(NO_GUARD)
  const popupRef = useRef<HTMLDivElement>(null)
  const lastFocusedRef = useRef<HTMLElement | null>(null)
  const isLeavingRef = useRef(false)
  /** สิ่งที่จะทำเมื่อเลือกไม่บันทึก มีค่า = กำลังถาม */
  const [leave, setLeave] = useState<{ run: () => void } | null>(null)
  if (!open && leave) setLeave(null)

  const ask = (run: () => void) => {
    isLeavingRef.current = false
    setLeave({ run })
  }

  const requestClose = () => {
    const { isDirty, isBusy } = guardRef.current
    if (isBusy) return
    if (isDirty) ask(onClose)
    else onClose()
  }

  useOutsideClick({ isActive: open && !isModal, switchOn, guardRef, onAsk: ask, onClose })

  const rememberFocus = ({ target }: FocusEvent<HTMLElement>) => {
    // event ของ React มาถึงจากกล่องยืนยันด้วย แม้จะไม่ได้อยู่ในแผง
    if (popupRef.current?.contains(target)) lastFocusedRef.current = target
  }

  const getStayFocus = () => {
    if (isLeavingRef.current) return false
    return lastFocusedRef.current?.isConnected ? lastFocusedRef.current : popupRef.current
  }

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!next) requestClose()
      }}
      modal={isModal}
      disablePointerDismissal={!isModal}
    >
      <SheetContent
        ref={popupRef}
        onFocusCapture={rememberFocus}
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
        <div className="min-h-0 flex-1 overflow-y-auto p-5 max-md:scroll-pb-22">
          <SheetGuardContext value={guardRef}>{children}</SheetGuardContext>
        </div>

        {footer && <SheetFooter className="border-t p-4">{footer}</SheetFooter>}

        {/* Base UI ไม่แสดงฉากหลังของกล่องที่ซ้อนอยู่ในแผง */}
        {leave && (
          <div aria-hidden className="fixed inset-0 z-10 animate-in bg-black/50 fade-in-0" />
        )}
        <LeaveDialog
          open={!!leave}
          title="ปิดโดยไม่บันทึกหรือไม่"
          description="สิ่งที่กรอกไว้จะหายไป"
          leaveText="ปิดโดยไม่บันทึก"
          getReturnFocus={getStayFocus}
          onStay={() => setLeave(null)}
          onLeave={() => {
            isLeavingRef.current = true
            setLeave(null)
            leave?.run()
          }}
        />
      </SheetContent>
    </Sheet>
  )
}
