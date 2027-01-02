import { randomUUID } from "node:crypto"

import { Prisma } from "../../../generated/prisma/client"
import { AppError } from "../../errors/app-error"
import { prisma } from "../../lib/prisma"
import { hasPermission } from "../../permissions"
import { startOfThaiDay } from "../../utils/thai-day"
import { lockCustomer } from "../customer/lock-customer"
import { ledgerSelect, type Actor } from "../payment/order-ledger"
import { saveReceipt } from "../payment/record-payment"
import { withLateRefund } from "./late-refunds"
import {
  assertSkuLimit,
  customerFieldsOf,
  deliveryFieldsOf,
  lockSellable,
  toLine,
  totalsOf,
  type Wanted,
} from "./order-content"
import type { CreateOrder } from "./order.schema"

const createdSelect = { id: true, number: true } satisfies Prisma.OrderSelect
const savedSelect = { ...ledgerSelect, ...createdSelect } satisfies Prisma.OrderSelect

const saveOrder = (actor: Actor, body: CreateOrder) =>
  prisma.$transaction(async (tx) => {
    if (body.dueAt < startOfThaiDay(new Date())) {
      throw new AppError(400, "วันรับต้องไม่ก่อนวันนี้", "dueAt")
    }

    const discount = new Prisma.Decimal(body.discount)
    const { deliveryFee, ...recipient } = deliveryFieldsOf(body)

    if (body.customerId) await lockCustomer(tx, body.customerId)
    const customer = await customerFieldsOf(tx, body)

    const wanted: Wanted = { skus: [], sets: [] }
    body.items.forEach((item, index) => {
      if (item.type === "SKU") {
        wanted.skus.push({ index, skuId: item.skuId, shownPrice: item.unitPrice })
      } else if (item.type === "SET") {
        wanted.sets.push({ index, setId: item.setId, sale: item, savedSkuIds: [] })
      }
    })
    const sellable = await lockSellable(tx, wanted)
    const lines = body.items.map((item, index) => toLine(item, index, sellable))
    assertSkuLimit(lines)

    const order = await tx.order.create({
      data: {
        requestId: body.requestId,
        channel: body.channel,
        fulfillment: body.fulfillment,
        dueAt: body.dueAt,
        ...customer,
        ...recipient,
        ...totalsOf(lines, discount, deliveryFee),
        discount,
        discountReason: discount.isZero() ? null : body.discountReason,
        deliveryFee,
        allergyNote: body.allergyNote,
        instructions: body.instructions,
        createdById: actor.id,
        activities: { create: { type: "CREATED", createdById: actor.id } },
      },
      select: savedSelect,
    })

    const items = lines.map((line) => ({ id: randomUUID(), ...line }))
    await tx.orderItem.createMany({
      data: items.map(({ imagePaths: _images, components: _components, ...item }, sortOrder) => ({
        ...item,
        orderId: order.id,
        sortOrder,
      })),
    })
    await tx.orderItemComponent.createMany({
      data: items.flatMap(({ id, components }) =>
        components.map((component) => ({ ...component, itemId: id })),
      ),
    })
    await tx.orderItemImage.createMany({
      data: items.flatMap(({ id, imagePaths }) =>
        imagePaths.map((path, sortOrder) => ({ itemId: id, path, sortOrder })),
      ),
    })
    if (body.payment) {
      // ใช้ requestId ของออเดอร์ เพราะบันทึกพร้อมกันเสมอ ส่งซ้ำจึงไม่มีทางได้เงินเพิ่ม
      await saveReceipt(
        tx,
        actor,
        await withLateRefund(tx, order),
        body.requestId,
        body.payment,
        "payment.",
      )
    }
    return { id: order.id, number: order.number }
  })

const findByRequestId = (requestId: string) =>
  prisma.order.findUnique({ where: { requestId }, select: createdSelect })

/** ต้องหาออเดอร์เดิมก่อนตรวจอย่างอื่น เพราะตอนส่งซ้ำ ราคาหรือวันอาจใช้ไม่ได้แล้ว */
export const createOrder = async (actor: Actor, body: CreateOrder) => {
  // route นี้เช็กแค่สิทธิ์ออเดอร์ แต่เงินมีสิทธิ์ของตัวเอง
  if (body.payment && !hasPermission(actor.role, "payment", "edit")) {
    throw new AppError(403, "คุณไม่มีสิทธิ์บันทึกเงิน")
  }
  const existing = await findByRequestId(body.requestId)
  if (existing) return { order: existing, isNew: false }

  try {
    return { order: await saveOrder(actor, body), isNew: true }
  } catch (error) {
    // คำขอเดียวกันที่ส่งมาพร้อมกันอาจบันทึกสำเร็จไปแล้ว ไม่ว่าคำขอนี้จะไม่ผ่านเพราะอะไร
    const saved = await findByRequestId(body.requestId).catch(() => null)
    if (!saved) throw error
    return { order: saved, isNew: false }
  }
}
