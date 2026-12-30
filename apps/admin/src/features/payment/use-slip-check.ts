"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { handleError } from "@/lib/handle-error"
import { latestOnly } from "@/lib/latest-only"
import { formatOrderNumber } from "@/lib/order-ref"
import { isImageLinkOld, SIGNED_LINK_REFETCH_MS } from "@/lib/signed-link"

import type { OpenSlip } from "./check-slip-button"
import { PAYMENT } from "./payment.const"
import { paymentQueries } from "./payment.queries"
import type { PaymentType } from "./payment.types"

/** กล่องตรวจสลิปของตาราง ซึ่งต้องโหลดยอดค้างและลิงก์สลิปใหม่ก่อนเปิดทุกครั้ง */
export function useSlipCheck(rows: PaymentType.ListItem[]) {
  const queryClient = useQueryClient()
  const containerRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLElement | null>(null)
  const [runLatest] = useState(latestOnly)
  /** key เปลี่ยนทุกครั้งที่เปิด ค่าที่กรอกครั้งก่อนจึงไม่ติดมา */
  const [target, setTarget] = useState<{ id: string; key: number } | null>(null)
  const [isOpen, setIsOpen] = useState(false)

  const { data, dataUpdatedAt, refetch } = useQuery({
    ...paymentQueries.slipCheck(target?.id ?? ""),
    enabled: isOpen,
    // เพิ่งโหลดก่อนเปิดกล่อง
    staleTime: 10_000,
    refetchInterval: SIGNED_LINK_REFETCH_MS,
  })

  // ต้องคงเดิมทุก render เพราะคอลัมน์สร้างจากค่านี้ ถ้าเปลี่ยน ปุ่มที่โฟกัสอยู่จะถูกสร้างใหม่
  const open = useCallback<OpenSlip>(
    async (id, trigger) => {
      try {
        const loaded = await runLatest(() =>
          queryClient.fetchQuery({
            ...paymentQueries.slipCheck(id),
            staleTime: 0,
            // ค่าปริยายจะรอเงียบ ๆ จนกว่าจะออนไลน์
            networkMode: "always",
          }),
        )
        // กดตรวจรายการอื่นไปแล้ว
        if (!loaded) return
        triggerRef.current = trigger
        setTarget((previous) => ({ id, key: (previous?.key ?? 0) + 1 }))
        setIsOpen(true)
      } catch (error) {
        toast.error(handleError(error, "เปิดสลิปไม่ได้ กรุณาลองอีกครั้ง"))
      }
    },
    [queryClient, runLatest],
  )

  useEffect(() => {
    // ตรวจแล้วปุ่มหายไปเมื่อตารางโหลดใหม่ โฟกัสจึงหลุดไปที่ body
    if (target && !isOpen && document.activeElement === document.body) {
      containerRef.current?.focus()
    }
  }, [target, isOpen, rows])

  const close = () => {
    setIsOpen(false)
    // คนอื่นตรวจไปแล้ว แถวในตารางจึงเก่า
    if (data && !data.actions.includes("CONFIRM")) {
      void queryClient.invalidateQueries({ queryKey: PAYMENT.queryKey.lists })
    }
  }

  return {
    containerRef,
    open,
    sheet: target &&
      data && {
        key: target.key,
        payment: data,
        props: {
          open: isOpen,
          orderName: `ออเดอร์ ${formatOrderNumber(data.order.number)}`,
          outstanding: data.order.outstanding,
          onImageError: () => {
            if (isImageLinkOld(dataUpdatedAt, Date.now())) void refetch({ cancelRefetch: false })
          },
          onClose: close,
          getReturnFocus: () =>
            triggerRef.current?.isConnected ? triggerRef.current : containerRef.current,
        },
      },
  }
}
