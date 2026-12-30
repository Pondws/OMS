"use client"

import Link from "next/link"
import { useRef } from "react"

import { CardBody } from "@/components/shared/card-body"
import { CUSTOMER, formatPhone, isPhone } from "@/features/customer"

import { DueTime } from "./due-time"
import { EraseOrder } from "./erase-order-dialog"
import { FulfillmentLabel } from "./fulfillment-label"
import type { OrderType } from "./order.types"

const linkClass =
  "rounded-sm text-link underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

function PhoneNumber({ phone }: { phone: string }) {
  // ลบลูกค้าแล้วช่องเบอร์ผู้รับเป็นข้อความ "ลบแล้ว"
  if (!isPhone(phone)) return phone
  return (
    <a href={`tel:${phone}`} className={`${linkClass} tabular-nums`}>
      {formatPhone(phone)}
    </a>
  )
}

export function OrderDelivery({ order }: { order: OrderType.Detail }) {
  return (
    <CardBody title="วันและวิธีรับ">
      <dl className="space-y-3 text-sm">
        <div>
          <dt className="text-muted-foreground">วันรับ</dt>
          <dd className="text-base font-semibold">
            <DueTime order={order} showText />
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">วิธีรับ</dt>
          <dd>
            <FulfillmentLabel fulfillment={order.fulfillment} />
          </dd>
        </div>
        {order.fulfillment === "DELIVERY" && (
          <>
            <div>
              <dt className="text-muted-foreground">ผู้รับ</dt>
              <dd className="wrap-anywhere">
                {order.recipientName ?? "–"}
                {order.recipientPhone && (
                  <>
                    {" · "}
                    <PhoneNumber phone={order.recipientPhone} />
                  </>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">ที่อยู่</dt>
              <dd className="wrap-anywhere whitespace-pre-line">
                {order.address ?? "–"} {order.postalCode}
              </dd>
            </div>
          </>
        )}
      </dl>
    </CardBody>
  )
}

export function OrderCustomer({ order }: { order: OrderType.Detail }) {
  const { customer, customerName, customerPhone } = order
  const cardRef = useRef<HTMLDivElement>(null)

  if (customer?.isDeleted) {
    return (
      <CardBody title="ลูกค้า">
        <p className="text-sm text-muted-foreground-strong">ข้อมูลลูกค้าคนนี้ถูกลบแล้ว</p>
      </CardBody>
    )
  }

  return (
    <div ref={cardRef} tabIndex={-1} role="group" aria-label="ลูกค้า" className="outline-none">
      <CardBody title="ลูกค้า">
        <div className="space-y-1 text-sm wrap-anywhere">
          <p className="text-base font-semibold">
            {customer ? (
              <Link href={CUSTOMER.path.edit(customer.id)} className={linkClass}>
                {customerName ?? "ดูข้อมูลลูกค้า"}
              </Link>
            ) : (
              (customerName ?? "ไม่ระบุชื่อ")
            )}
          </p>
          {!customer && <p className="text-muted-foreground-strong">ลูกค้าหน้าร้าน</p>}
          {customerPhone && (
            <p>
              <PhoneNumber phone={customerPhone} />
            </p>
          )}
        </div>
        {!customer && <EraseOrder key={order.id} order={order} getCard={() => cardRef.current} />}
      </CardBody>
    </div>
  )
}
