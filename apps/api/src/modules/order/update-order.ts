import { randomUUID } from "node:crypto"
import { isDeepStrictEqual } from "node:util"

import { Prisma } from "../../../generated/prisma/client"
import { AppError } from "../../errors/app-error"
import { prisma } from "../../lib/prisma"
import { nextUpdatedAt } from "../../utils/next-updated-at"
import { startOfThaiDay } from "../../utils/thai-day"
import { CUSTOMER_NOT_FOUND, lockCustomerRow } from "../customer/lock-customer"
import type { Actor } from "../payment/order-ledger"
import { editIdOf } from "./edit-id"
import { lockOrder } from "./lock-order"
import {
  assertSkuLimit,
  customerFieldsOf,
  deliveryFieldsOf,
  lockSellable,
  toLine,
  totalsOf,
  type Wanted,
} from "./order-content"
import {
  componentChanges,
  describeOrderChanges,
  editAccess,
  editNote,
  type OrderContent,
  type OrderLine,
} from "./order.edit"
import type { UpdateOrder } from "./order.schema"
import { eraseRescheduleReasons } from "./reschedule-note"

type Tx = Prisma.TransactionClient

const resultSelect = { id: true, status: true, updatedAt: true } satisfies Prisma.OrderSelect

const lineSelect = {
  id: true,
  type: true,
  skuId: true,
  setId: true,
  name: true,
  variantLabel: true,
  skuCode: true,
  details: true,
  cakeMessage: true,
  unitPrice: true,
  quantity: true,
  sortOrder: true,
  images: { orderBy: { sortOrder: "asc" }, select: { path: true } },
  components: {
    orderBy: { sortOrder: "asc" },
    select: { skuId: true, name: true, variantLabel: true, quantity: true },
  },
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
type NewComponent = ReturnType<typeof toLine>["components"][number]
type Line = OrderLine & {
  skuId: string | null
  setId: string | null
  skuCode: string | null
  /** ต้องบันทึกแทนของเดิมทั้งหมด ว่าง = ของที่บันทึกแล้วต้องไม่ถูกเขียนใหม่ */
  newComponents: NewComponent[]
}

const toSavedLine = ({ images, sortOrder: _, ...item }: SavedItem): Line => ({
  ...item,
  imagePaths: images.map(({ path }) => path),
  newComponents: [],
})

const SAVED_TYPES = { SAVED_SKU: "SKU", SAVED_SET: "SET" } as const

const resolveLines = async (tx: Tx, body: UpdateOrder, saved: Line[]): Promise<Line[]> => {
  const findSaved = (id: string, type: Line["type"], index: number) => {
    const line = saved.find((item) => item.id === id && item.type === type)
    if (!line) {
      throw new AppError(400, "มีรายการที่ไม่ได้อยู่ในออเดอร์นี้ กรุณาโหลดออเดอร์ใหม่", `items.${index}.id`)
    }
    return line
  }

  const wanted: Wanted = { skus: [], sets: [] }
  body.items.forEach((item, index) => {
    if (item.type === "CUSTOM") return
    if (item.type === "SKU") {
      wanted.skus.push({ index, skuId: item.skuId, shownPrice: item.unitPrice })
      return
    }
    if (item.type === "SET") {
      if (item.id && findSaved(item.id, "SET", index).setId !== item.setId) {
        throw new AppError(400, "รายการนี้เป็นเซ็ตอื่น กรุณาโหลดออเดอร์ใหม่", `items.${index}.setId`)
      }
      wanted.sets.push({ index, setId: item.setId, sale: item, savedSkuIds: [] })
      return
    }
    const { quantity, skuId, setId, components } = findSaved(item.id, SAVED_TYPES[item.type], index)
    // ส่วนที่เพิ่มคือการขายใหม่ จึงต้องยังขายอยู่ แต่ของที่รับไว้แล้วเก็บหรือลดได้เสมอ
    if (item.quantity <= quantity) return
    if (skuId) wanted.skus.push({ index, skuId, shownPrice: null })
    if (setId) {
      const savedSkuIds = components.map((component) => component.skuId)
      wanted.sets.push({ index, setId, sale: null, savedSkuIds })
    }
  })
  const sellable = await lockSellable(tx, wanted)

  return body.items.map((item, index) => {
    if (item.type === "SAVED_SKU" || item.type === "SAVED_SET") {
      return { ...findSaved(item.id, SAVED_TYPES[item.type], index), quantity: item.quantity }
    }
    const line = toLine(item, index, sellable)
    const added = { ...line, newComponents: line.components, details: null, cakeMessage: null }
    if (item.type === "SKU") return { ...added, id: null }
    if (item.type === "SET") {
      if (!item.id) return { ...added, id: null }
      const before = findSaved(item.id, "SET", index)
      // ลูกค้าได้ของเท่าเดิม ราคาที่ตกลงไว้จึงต้องไม่เปลี่ยนตามเซ็ตล่าสุด
      const isSame = componentChanges(before.components, line.components).length === 0
      return isSame ? { ...before, quantity: item.quantity } : { ...added, id: item.id }
    }
    if (item.id) findSaved(item.id, "CUSTOM", index)
    const { details = null, cakeMessage = null } = item
    return { ...added, details, cakeMessage, id: item.id ?? null }
  })
}

const saveLines = async (tx: Tx, orderId: string, saved: SavedItem[], lines: Line[]) => {
  const keptIds = lines.flatMap(({ id }) => id ?? [])
  await tx.orderItem.deleteMany({ where: { orderId, id: { notIn: keptIds } } })

  const rows = lines.map((line, sortOrder) => {
    const { id, imagePaths, components: _components, newComponents, ...fields } = line
    const before = saved.find((item) => item.id === id)
    const paths = before?.images.map(({ path }) => path) ?? []
    return {
      id: id ?? randomUUID(),
      before,
      fields: { ...fields, sortOrder },
      imagePaths,
      newComponents,
      hasNewImages: !isDeepStrictEqual(paths, imagePaths),
    }
  })
  // ลบรูปเดิมของทุกรายการก่อน เพราะ path ห้ามซ้ำ และรูปอาจย้ายไปอีกรายการ
  await tx.orderItemImage.deleteMany({
    where: { itemId: { in: rows.flatMap((row) => (row.hasNewImages ? [row.id] : [])) } },
  })

  for (const { id, before, fields } of rows) {
    if (!before) continue
    const { id: _id, images: _images, components: _components, ...current } = before
    const isSame =
      fields.unitPrice.equals(current.unitPrice) &&
      isDeepStrictEqual({ ...fields, unitPrice: null }, { ...current, unitPrice: null })
    if (!isSame) await tx.orderItem.update({ where: { id }, data: fields, select: { id: true } })
  }
  await tx.orderItem.createMany({
    data: rows.flatMap(({ id, before, fields }) => (before ? [] : [{ id, orderId, ...fields }])),
  })
  await tx.orderItemComponent.deleteMany({
    where: {
      itemId: {
        in: rows.flatMap(({ id, before, newComponents }) =>
          before && newComponents.length ? [id] : [],
        ),
      },
    },
  })
  await tx.orderItemComponent.createMany({
    data: rows.flatMap(({ id, newComponents }) =>
      newComponents.map((component) => ({ ...component, itemId: id })),
    ),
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
      assertSkuLimit(lines)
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
        if ((await eraseRescheduleReasons(tx, { id })) > 0) {
          changes.push("ล้างเหตุผลที่เลื่อนนัดของลูกค้าเดิม")
        }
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
