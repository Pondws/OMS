import { createHash, randomUUID } from "node:crypto"
import { isDeepStrictEqual } from "node:util"

import { Prisma } from "../../../generated/prisma/client"
import { AppError } from "../../errors/app-error"
import { prisma } from "../../lib/prisma"
import { nextUpdatedAt } from "../../utils/next-updated-at"
import { startOfThaiDay } from "../../utils/thai-day"
import { CUSTOMER_NOT_FOUND, lockCustomerRow } from "../customer/lock-customer"
import type { Actor } from "../payment/order-ledger"
import { lockOrder } from "./lock-order"
import {
  assertSellable,
  customerFieldsOf,
  deliveryFieldsOf,
  lockSkus,
  toLine,
  totalsOf,
  type WantedSku,
} from "./order-content"
import {
  describeOrderChanges,
  editAccess,
  editNote,
  type OrderContent,
  type OrderLine,
} from "./order.edit"
import type { UpdateOrder } from "./order.schema"

type Tx = Prisma.TransactionClient

const resultSelect = { id: true, status: true, updatedAt: true } satisfies Prisma.OrderSelect

const lineSelect = {
  id: true,
  type: true,
  skuId: true,
  name: true,
  variantLabel: true,
  skuCode: true,
  details: true,
  cakeMessage: true,
  unitPrice: true,
  quantity: true,
  sortOrder: true,
  images: { orderBy: { sortOrder: "asc" }, select: { path: true } },
} satisfies Prisma.OrderItemSelect

const orderSelect = {
  ...resultSelect,
  channel: true,
  fulfillment: true,
  dueAt: true,
  customerId: true,
  customer: { select: { deletedAt: true } },
  customerName: true,
  customerPhone: true,
  recipientName: true,
  recipientPhone: true,
  address: true,
  postalCode: true,
  discount: true,
  discountReason: true,
  deliveryFee: true,
  allergyNote: true,
  instructions: true,
  total: true,
  items: { orderBy: { sortOrder: "asc" }, select: lineSelect },
} satisfies Prisma.OrderSelect

type SavedItem = Prisma.OrderItemGetPayload<{ select: typeof lineSelect }>
type Line = OrderLine & { skuId: string | null; skuCode: string | null }

/**
 * id ของประวัติคำนวณจากคนแก้ เวอร์ชันเดิม และเนื้อหา คำขอเดิมที่คำตอบหายจึงหาเจอว่าสำเร็จไปแล้ว
 * แม้มีคนแก้ต่อจนเนื้อหาในออเดอร์ไม่เหมือนที่ส่งมา
 */
const editIdOf = (actor: Actor, orderId: string, body: UpdateOrder) => {
  const hex = createHash("sha256")
    .update(JSON.stringify([actor.id, orderId, body]))
    .digest("hex")
  // รูปแบบ UUID รุ่น 8 ซึ่งใช้กับค่าที่กำหนดเอง
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    `8${hex.slice(13, 16)}`,
    `8${hex.slice(17, 20)}`,
    hex.slice(20, 32),
  ].join("-")
}

const toSavedLine = ({ images, sortOrder: _, ...item }: SavedItem): Line => ({
  ...item,
  imagePaths: images.map(({ path }) => path),
})

const resolveLines = async (tx: Tx, body: UpdateOrder, saved: Line[]): Promise<Line[]> => {
  const findSaved = (id: string, type: Line["type"], index: number) => {
    const line = saved.find((item) => item.id === id && item.type === type)
    if (!line) {
      throw new AppError(400, "มีรายการที่ไม่ได้อยู่ในออเดอร์นี้ กรุณาโหลดออเดอร์ใหม่", `items.${index}.id`)
    }
    return line
  }

  const wanted = body.items.flatMap<WantedSku>((item, index) => {
    if (item.type === "SKU") return [{ index, skuId: item.skuId, shownPrice: item.unitPrice }]
    if (item.type === "CUSTOM") return []
    const line = findSaved(item.id, "SKU", index)
    // ส่วนที่เพิ่มคือการขายใหม่ จึงต้องยังขายอยู่ แต่ของที่รับไว้แล้วเก็บหรือลดได้เสมอ
    return item.quantity > line.quantity ? [{ index, skuId: line.skuId!, shownPrice: null }] : []
  })
  const skus = await lockSkus(
    tx,
    wanted.map(({ skuId }) => skuId),
  )
  assertSellable(wanted, skus)

  return body.items.map((item, index) => {
    if (item.type === "SAVED_SKU") {
      return { ...findSaved(item.id, "SKU", index), quantity: item.quantity }
    }
    const empty = {
      skuId: null,
      skuCode: null,
      variantLabel: null,
      details: null,
      cakeMessage: null,
    }
    if (item.type === "SKU") return { ...empty, ...toLine(item, skus), id: null }
    if (item.id) findSaved(item.id, "CUSTOM", index)
    const { details = null, cakeMessage = null } = item
    return { ...empty, ...toLine(item, skus), details, cakeMessage, id: item.id ?? null }
  })
}

const saveLines = async (tx: Tx, orderId: string, saved: SavedItem[], lines: Line[]) => {
  const keptIds = lines.flatMap(({ id }) => id ?? [])
  await tx.orderItem.deleteMany({ where: { orderId, id: { notIn: keptIds } } })

  const rows = lines.map(({ id, imagePaths, ...fields }, sortOrder) => {
    const before = saved.find((item) => item.id === id)
    const paths = before?.images.map(({ path }) => path) ?? []
    return {
      id: id ?? randomUUID(),
      before,
      fields: { ...fields, sortOrder },
      imagePaths,
      hasNewImages: !isDeepStrictEqual(paths, imagePaths),
    }
  })
  // ลบรูปเดิมของทุกรายการก่อน เพราะ path ห้ามซ้ำ และรูปอาจย้ายไปอีกรายการ
  await tx.orderItemImage.deleteMany({
    where: { itemId: { in: rows.flatMap((row) => (row.hasNewImages ? [row.id] : [])) } },
  })

  for (const { id, before, fields } of rows) {
    if (!before) continue
    const { id: _id, images: _images, ...current } = before
    const isSame =
      fields.unitPrice.equals(current.unitPrice) &&
      isDeepStrictEqual({ ...fields, unitPrice: null }, { ...current, unitPrice: null })
    if (!isSame) await tx.orderItem.update({ where: { id }, data: fields, select: { id: true } })
  }
  await tx.orderItem.createMany({
    data: rows.flatMap(({ id, before, fields }) => (before ? [] : [{ id, orderId, ...fields }])),
  })
  await tx.orderItemImage.createMany({
    data: rows.flatMap(({ id, hasNewImages, imagePaths }) =>
      hasNewImages ? imagePaths.map((path, sortOrder) => ({ itemId: id, path, sortOrder })) : [],
    ),
  })
}

export const updateOrder = (actor: Actor, id: string, body: UpdateOrder) =>
  prisma.$transaction(
    async (tx) => {
      // ล็อกเฉพาะลูกค้าที่ออเดอร์จะเป็นของเขา กันการลบที่สวนมา ส่วนลูกค้าเดิมลบไม่ได้ตราบใดที่ออเดอร์นี้ยังไม่จบ
      const customer = body.customerId ? await lockCustomerRow(tx, body.customerId) : undefined
      await lockOrder(tx, id)
      const order = await tx.order.findUniqueOrThrow({ where: { id }, select: orderSelect })

      const editId = editIdOf(actor, id, body)
      if (order.updatedAt.getTime() !== body.updatedAt.getTime()) {
        const applied = await tx.orderActivity.findUnique({
          where: { id: editId },
          select: { id: true },
        })
        if (applied) return { id, status: order.status, updatedAt: order.updatedAt }
        throw new AppError(409, "มีคนแก้ไขหรือเปลี่ยนสถานะออเดอร์นี้ไปแล้ว สิ่งที่แก้จึงยังไม่ได้บันทึก", "updatedAt")
      }

      const access = editAccess({
        status: order.status,
        role: actor.role,
        isCustomerErased: !!order.customer?.deletedAt,
      })
      if (!access.isAllowed) throw new AppError(access.isRoleLow ? 403 : 409, access.blocker!)
      if (body.customerId && (!customer || customer.isErased)) {
        throw new AppError(404, CUSTOMER_NOT_FOUND)
      }
      const isDueChanged = body.dueAt.getTime() !== order.dueAt.getTime()
      if (isDueChanged && body.dueAt < startOfThaiDay(new Date())) {
        throw new AppError(400, "วันรับต้องไม่ก่อนวันนี้", "dueAt")
      }

      const discount = new Prisma.Decimal(body.discount)
      const { deliveryFee, ...recipient } = deliveryFieldsOf(body)
      const isSameCustomer = !!body.customerId && body.customerId === order.customerId
      const { customerName, customerPhone } = isSameCustomer
        ? order
        : await customerFieldsOf(tx, body)

      const before = { ...order, lines: order.items.map(toSavedLine) }
      const lines = await resolveLines(tx, body, before.lines)
      const totals = totalsOf(lines, discount, deliveryFee)
      const fields: Omit<OrderContent, "lines"> = {
        channel: body.channel,
        fulfillment: body.fulfillment,
        dueAt: body.dueAt,
        customerId: body.customerId ?? null,
        customerName: customerName ?? null,
        customerPhone: customerPhone ?? null,
        recipientName: recipient.recipientName ?? null,
        recipientPhone: recipient.recipientPhone ?? null,
        address: recipient.address ?? null,
        postalCode: recipient.postalCode ?? null,
        discount,
        discountReason: discount.isZero() ? null : (body.discountReason ?? null),
        deliveryFee,
        allergyNote: body.allergyNote ?? null,
        instructions: body.instructions ?? null,
      }

      const changes = describeOrderChanges(before, { ...fields, lines })
      if (!changes.length) return { id, status: order.status, updatedAt: order.updatedAt }

      if (order.customerId && order.customerId !== fields.customerId) {
        // การลบลูกค้าเดิมหลังจากนี้หาออเดอร์นี้ไม่เจอแล้ว ข้อความเรื่องของเขาจึงไม่มีทางถูกล้างอีก
        const cleared = await tx.orderActivity.updateMany({
          where: { orderId: id, type: "NOTE", note: { not: null } },
          data: { note: null },
        })
        if (cleared.count > 0) changes.push("ล้างบันทึกภายในของลูกค้าเดิม")
      }

      await saveLines(tx, id, order.items, lines)
      const updatedAt = nextUpdatedAt(order.updatedAt)
      const saved = await tx.order.update({
        where: { id },
        data: { ...fields, ...totals, updatedAt },
        select: resultSelect,
      })
      await tx.orderActivity.create({
        data: {
          id: editId,
          orderId: id,
          type: "EDITED",
          note: editNote(changes, order.total, totals.total),
          createdById: actor.id,
          // ต้องมากกว่าเวอร์ชันเดิมเสมอ การตรวจคำขอเปลี่ยนสถานะซ้ำใช้เวลานี้
          createdAt: updatedAt,
        },
        select: { id: true },
      })
      return saved
    },
    // ออเดอร์มีได้ 50 รายการและแก้ทีละแถว เหตุผลเดียวกับการเปลี่ยนสถานะ
    { timeout: 15_000 },
  )
