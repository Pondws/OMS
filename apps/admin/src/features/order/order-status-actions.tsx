"use client"

import { useId, useRef, useState } from "react"
import { ChevronDown } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

import { OrderStatusDialog } from "./order-status-dialog"
import { getStepText, splitSteps } from "./order-status-form"
import type { OrderType } from "./order.types"

/** id ของเหตุผลที่ปุ่มหลักยังกดไม่ได้ ซึ่งแสดงแยกจากปุ่ม */
const BLOCKED_ID = "order-next-step-blocked"

/** เหตุผลที่ยังไปขั้นถัดไปไม่ได้ */
export function NextStepNotice({ steps }: { steps: OrderType.StatusStep[] }) {
  const { primary } = splitSteps(steps)
  if (!primary || primary.isAllowed) return null
  return (
    <div
      id={BLOCKED_ID}
      className="rounded-md border border-warning bg-warning-soft p-3 text-sm wrap-anywhere"
    >
      <p className="font-semibold text-warning">
        ยังกด &quot;{getStepText(primary).action}&quot; ไม่ได้
      </p>
      {primary.blockers.map((blocker) => (
        <p key={blocker}>{blocker}</p>
      ))}
    </div>
  )
}

function StepMenuItem({ step, onSelect }: { step: OrderType.StatusStep; onSelect: () => void }) {
  const reasonId = useId()
  const isBlocked = !step.isAllowed
  return (
    <>
      <DropdownMenuItem
        variant={step.kind === "CANCEL" ? "destructive" : "default"}
        disabled={isBlocked}
        aria-describedby={isBlocked ? reasonId : undefined}
        onClick={onSelect}
      >
        {getStepText(step).action}
      </DropdownMenuItem>
      {isBlocked && (
        <p id={reasonId} className="px-1.5 pb-1 text-xs wrap-anywhere text-muted-foreground-strong">
          {step.blockers.join(" ")}
        </p>
      )}
    </>
  )
}

/** ปุ่มหลักของขั้นถัดไปปุ่มเดียว ขั้นอื่นทั้งหมดอยู่ในเมนู */
export function OrderStatusActions({ order }: { order: OrderType.Detail }) {
  const [target, setTarget] = useState<OrderType.Status | null>(null)
  const [isOpen, setIsOpen] = useState(false)
  const [openCount, setOpenCount] = useState(0)
  const rootRef = useRef<HTMLDivElement>(null)
  const menuRef = useRef<HTMLButtonElement>(null)
  const primaryRef = useRef<HTMLButtonElement>(null)
  const { primary, others } = splitSteps(order.statusSteps)

  const show = (to: OrderType.Status) => {
    setTarget(to)
    setOpenCount((count) => count + 1)
    setIsOpen(true)
  }

  return (
    // อยู่ตลอดแม้ไม่มีปุ่มเหลือ โฟกัสหลังเปลี่ยนสถานะจึงไม่หลุดไปต้นหน้า
    <div
      ref={rootRef}
      tabIndex={-1}
      role="group"
      aria-label="เปลี่ยนสถานะออเดอร์"
      className="flex flex-wrap gap-2 outline-none"
    >
      {others.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger ref={menuRef} render={<Button variant="outline" />}>
            อื่น ๆ
            <ChevronDown />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-72">
            {others.map((step) => (
              <StepMenuItem key={step.to} step={step} onSelect={() => show(step.to)} />
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      {primary && (
        <Button
          ref={primaryRef}
          disabled={!primary.isAllowed}
          aria-describedby={primary.isAllowed ? undefined : BLOCKED_ID}
          onClick={() => show(primary.to)}
        >
          {getStepText(primary).action}
        </Button>
      )}
      {target && (
        <OrderStatusDialog
          key={openCount}
          open={isOpen}
          order={order}
          to={target}
          onClose={() => setIsOpen(false)}
          getReturnFocus={(isChanged) => {
            if (isChanged) return rootRef.current
            return target === primary?.to ? primaryRef.current : menuRef.current
          }}
        />
      )}
    </div>
  )
}
