"use client"

import Link from "next/link"
import { Copy, MapPin, TriangleAlert } from "lucide-react"
import { toast } from "sonner"

import { Button, buttonVariants } from "@/components/ui/button"
import { formatPhone, isPhone } from "@/features/customer"
import { FulfillmentLabel, isOverdue, OrderStatusBadge } from "@/features/order"
import { useNow } from "@/hooks/use-now"
import { formatThaiDay, toThaiTime } from "@/lib/day"
import { formatBaht } from "@/lib/format-money"
import { formatOrderNumber, getOrderPath } from "@/lib/order-ref"
import { toSatang } from "@/lib/satang"
import { cn } from "@/lib/utils"

import { getAddressText, getContact, getMapUrl } from "./schedule.display"
import type { ScheduleType } from "./schedule.types"

const MAX_ITEMS = 4

type Props = {
  stop: ScheduleType.Stop
  /** แสดงวันที่และวิธีรับด้วย สำหรับการ์ดที่ไม่ได้อยู่ใต้หัวข้อของวันและวิธีรับนั้น */
  isStandalone?: boolean
}

const copyAddress = async (address: string) => {
  try {
    await navigator.clipboard.writeText(address)
    toast.success("คัดลอกที่อยู่แล้ว")
  } catch {
    toast.error("คัดลอกไม่สำเร็จ กรุณาเลือกข้อความที่อยู่แล้วคัดลอกเอง")
  }
}

export function StopCard({ stop, isStandalone = false }: Props) {
  const isLate = isOverdue(stop, useNow())
  const { name, phone } = getContact(stop)
  const address = getAddressText(stop)
  const hiddenCount = stop.items.length - MAX_ITEMS

  return (
    <article className="relative space-y-3 rounded-md border bg-card p-4 hover:border-selected-border has-[h3_a:focus-visible]:outline-2 has-[h3_a:focus-visible]:outline-offset-2 has-[h3_a:focus-visible]:outline-ring">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p
          className={cn(
            "flex flex-wrap items-baseline gap-x-2 font-semibold",
            isLate && "text-destructive",
          )}
        >
          <span className="text-2xl font-bold tabular-nums">
            {toThaiTime(Date.parse(stop.dueAt))}
          </span>
          {isStandalone && <span className="tabular-nums">{formatThaiDay(stop.dueAt)}</span>}
          {isLate && (
            <span className="inline-flex items-center gap-1 text-sm">
              <TriangleAlert className="size-4 shrink-0" aria-hidden />
              เลยกำหนด
            </span>
          )}
        </p>
        <OrderStatusBadge status={stop.status} />
      </div>

      <div className="space-y-1 text-sm wrap-anywhere">
        <h3 className="text-base font-semibold">
          <Link
            href={getOrderPath(stop.id)}
            // ทั้งการ์ดกดได้ แต่โปรแกรมอ่านหน้าจอได้ยินแค่เลขออเดอร์กับชื่อ
            className="outline-none after:absolute after:inset-0"
          >
            <span className="tabular-nums">{formatOrderNumber(stop.number)}</span>{" "}
            {name ?? "ไม่ระบุชื่อ"}
          </Link>
        </h3>
        {isStandalone && <FulfillmentLabel fulfillment={stop.fulfillment} />}
        {phone && isPhone(phone) && (
          <p>
            <a
              href={`tel:${phone}`}
              className="relative z-1 rounded-sm text-link tabular-nums underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {formatPhone(phone)}
            </a>
          </p>
        )}
        {address && <p className="relative z-1 w-fit whitespace-pre-line">{address}</p>}
      </div>

      {address && (
        <div className="relative z-1 flex w-fit flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => void copyAddress(address)}>
            <Copy />
            คัดลอกที่อยู่
          </Button>
          <a
            href={getMapUrl(address)}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            <MapPin />
            เปิดแผนที่
            <span className="sr-only">(เปิดแท็บใหม่)</span>
          </a>
        </div>
      )}

      <ul className="space-y-1 text-sm wrap-anywhere">
        {stop.items.slice(0, MAX_ITEMS).map((item, index) => (
          // รายการไม่มี id และลำดับมาจาก API
          <li key={index}>
            <span className="font-semibold tabular-nums">{item.quantity.toLocaleString()} ×</span>{" "}
            {item.name}
            {item.variantLabel && (
              <span className="text-muted-foreground-strong"> ({item.variantLabel})</span>
            )}
          </li>
        ))}
        {hiddenCount > 0 && (
          <li className="font-medium">และอีก {hiddenCount.toLocaleString()} รายการ</li>
        )}
      </ul>

      <MoneyDue stop={stop} />
    </article>
  )
}

function MoneyDue({ stop }: { stop: ScheduleType.Stop }) {
  if (toSatang(stop.outstanding) === BigInt(0)) {
    return <p className="text-sm font-medium text-success">ไม่มียอดต้องเก็บ</p>
  }
  return (
    <div className="text-sm">
      <p className="text-base font-semibold text-warning">ต้องเก็บ {formatBaht(stop.outstanding)}</p>
      {toSatang(stop.pendingAmount) > BigInt(0) && (
        <p>มีสลิปรอตรวจ {formatBaht(stop.pendingAmount)} ซึ่งยังไม่หักจากยอดนี้</p>
      )}
    </div>
  )
}
