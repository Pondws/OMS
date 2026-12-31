"use client"

import Link from "next/link"
import { useRef, useState, type ReactNode } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { Button, buttonVariants } from "@/components/ui/button"
import { getChangedText } from "@/features/order"
import { useCan } from "@/hooks/use-me"
import { handleError, isResultUnknown } from "@/lib/handle-error"
import { MODULE_PAGES } from "@/lib/module-pages"
import { getOrderPath } from "@/lib/order-ref"

import { DoneDialog } from "./done-dialog"
import { LARGE_BUTTON, STEP_TEXT } from "./production.const"
import {
  getVisibleSteps,
  isResultStillUnknown,
  isWaitingForReload,
  type Refusal,
} from "./production.display"
import { changeTicketStatusMutation } from "./production.queries"
import type { ProductionType } from "./production.types"

type Props = {
  ticket: ProductionType.Ticket
  dataUpdatedAt: number
  /** ข้อมูลที่ใช้ทำเค้กเปลี่ยนไป และครัวยังไม่ได้กดว่าตรวจแล้ว */
  isChanged: boolean
  onReviewed: () => void
}

/** เวอร์ชันที่เห็นตอนเปิดกล่อง และขั้นสำรองระหว่างที่กล่องกำลังปิดหลังเปลี่ยนสถานะ */
type Confirming = { updatedAt: string; step: ProductionType.Step }

function Notice({
  title,
  tone = "warning",
  children,
}: {
  title: string
  tone?: "warning" | "error"
  children?: ReactNode
}) {
  return (
    <div role="alert" className="text-sm wrap-anywhere">
      <p
        className={
          tone === "error" ? "font-semibold text-destructive" : "font-semibold text-warning"
        }
      >
        {title}
      </p>
      {children}
    </div>
  )
}

export function TicketActions({ ticket, dataUpdatedAt, isChanged, onReviewed }: Props) {
  const canChange = useCan("production", "edit")
  const canViewOrder = useCan("order", "view")
  const canViewStock = useCan("inventory", "view")
  const [refusal, setRefusal] = useState<Refusal | null>(null)
  const [unknownBody, setUnknownBody] = useState<ProductionType.StatusBody | null>(null)
  const [confirming, setConfirming] = useState<Confirming | null>(null)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const barRef = useRef<HTMLDivElement>(null)
  const { mutate, isPending, isSuccess, reset } = useMutation(
    changeTicketStatusMutation(useQueryClient(), ticket.id),
  )

  const steps = getVisibleSteps(ticket.steps)
  const primary = steps.find(({ isPrimary }) => isPrimary)
  const blockers = primary && !primary.isAllowed ? primary.blockers : []
  const isUnknown = !isPending && isResultStillUnknown(unknownBody, ticket)
  const isReloading = isWaitingForReload(refusal, dataUpdatedAt)
  const isLocked = isPending || isReloading
  // ปุ่มที่กดหายหรือถูกปิดหลังส่ง โฟกัสจึงต้องมีที่อยู่ใกล้ข้อความที่บอกผล
  const focusBar = () => barRef.current?.focus({ preventScroll: true })

  const send = (body: ProductionType.StatusBody) => {
    setRefusal(null)
    mutate(body, {
      onSuccess: ({ status }) => {
        setUnknownBody(null)
        toast.success(getChangedText(ticket.number, body.to, status))
      },
      onError: (error) => {
        if (isResultUnknown(error)) return setUnknownBody(body)
        setUnknownBody(null)
        setRefusal({ message: handleError(error), at: Date.now() })
      },
      onSettled: () => {
        // กล่องคืนโฟกัสเองตอนปิด ถ้าย้ายก่อน โฟกัสจะไปอยู่หลังกล่องที่ยังเปิดอยู่
        if (isDialogOpen) setIsDialogOpen(false)
        else focusBar()
      },
    })
  }

  const start = (to: ProductionType.StepTo) => {
    if (ticket.status !== "READY") send({ from: ticket.status, updatedAt: ticket.updatedAt, to })
  }

  const press = (step: ProductionType.Step) => {
    // เริ่มผลิตไม่ตัดสต็อกและผู้จัดการย้อนได้ จึงไม่ต้องถามก่อน
    if (step.to === "IN_PRODUCTION") return start(step.to)
    reset()
    setConfirming({ updatedAt: ticket.updatedAt, step })
    setIsDialogOpen(true)
  }

  const renderMessage = () => {
    if (isUnknown) {
      return (
        <Notice title="ยังไม่รู้ว่าเปลี่ยนสถานะสำเร็จหรือไม่">
          <p>กดส่งอีกครั้งเพื่อตรวจสอบ ถ้าครั้งก่อนสำเร็จแล้ว สต็อกจะไม่ถูกตัดซ้ำ</p>
        </Notice>
      )
    }
    // API ปฏิเสธด้วยเหตุผลเดียวกับที่ข้อมูลล่าสุดบอก จึงแสดงครั้งเดียว
    const refused = refusal && !blockers.includes(refusal.message) ? refusal.message : null
    return (
      <>
        {refused && (
          <Notice tone="error" title="กดครั้งก่อนไม่สำเร็จ">
            <p>{refused}</p>
          </Notice>
        )}
        {isChanged && (
          <Notice title="ใบงานนี้เพิ่งเปลี่ยน">
            <p>ตรวจการแพ้อาหารและรายการด้านบนอีกครั้งก่อนทำต่อ</p>
          </Notice>
        )}
        {primary && blockers.length > 0 && (
          <Notice title={canChange ? `ยังกด "${STEP_TEXT[primary.to]}" ไม่ได้` : "คุณดูใบงานได้อย่างเดียว"}>
            {blockers.map((blocker) => (
              <p key={blocker}>{blocker}</p>
            ))}
          </Notice>
        )}
        {ticket.status === "READY" && (
          <p className="text-sm">
            <span className="font-semibold text-success">ทำเสร็จแล้ว</span> ถ้ากดผิด
            ให้ผู้จัดการย้อนสถานะที่หน้าออเดอร์
          </p>
        )}
      </>
    )
  }

  const renderButtons = () => {
    if (isUnknown && unknownBody) {
      return (
        <Button className={LARGE_BUTTON} onClick={() => send(unknownBody)}>
          ส่งอีกครั้ง
        </Button>
      )
    }
    if (isChanged) {
      return (
        <Button
          className={LARGE_BUTTON}
          disabled={isLocked}
          onClick={() => {
            setRefusal(null)
            onReviewed()
            focusBar()
          }}
        >
          ตรวจแล้ว
        </Button>
      )
    }
    // ขั้นหลักของครัวติดได้แค่สต็อก เพราะเค้กสั่งทำที่ยังไม่เริ่มมีขั้นหลักเป็นเริ่มผลิต
    const isShortOfStock = canChange && primary?.to === "READY" && !primary.isAllowed
    return (
      <>
        {isShortOfStock && canViewStock && (
          <Link
            href={MODULE_PAGES.inventory.path}
            className={buttonVariants({ variant: "outline", className: LARGE_BUTTON })}
          >
            ไปรับของเข้าที่หน้าสต็อก
          </Link>
        )}
        {canChange &&
          steps.map((step) => (
            <Button
              key={step.to}
              variant={step.isPrimary ? "default" : "outline"}
              className={LARGE_BUTTON}
              disabled={isLocked || !step.isAllowed}
              onClick={() => press(step)}
            >
              {STEP_TEXT[step.to]}
            </Button>
          ))}
      </>
    )
  }

  return (
    <div
      ref={barRef}
      tabIndex={-1}
      role="group"
      aria-label="เปลี่ยนสถานะใบงาน"
      className="flex flex-wrap items-center gap-3 outline-none"
    >
      <div className="max-h-[40svh] min-w-0 flex-1 basis-72 space-y-2 overflow-y-auto">
        {renderMessage()}
      </div>
      <div className="ml-auto flex flex-wrap justify-end gap-2">
        {canViewOrder && (
          <Link
            href={getOrderPath(ticket.id)}
            className={buttonVariants({ variant: "outline", className: LARGE_BUTTON })}
          >
            เปิดหน้าออเดอร์
          </Link>
        )}
        {renderButtons()}
      </div>

      {confirming && (
        <DoneDialog
          open={isDialogOpen}
          number={ticket.number}
          step={ticket.steps.find(({ to }) => to === confirming.step.to) ?? confirming.step}
          isStale={isChanged || ticket.updatedAt !== confirming.updatedAt}
          isSending={isPending || isSuccess}
          onConfirm={() => start(confirming.step.to)}
          onClose={() => setIsDialogOpen(false)}
          getReturnFocus={() => barRef.current}
        />
      )}
    </div>
  )
}
