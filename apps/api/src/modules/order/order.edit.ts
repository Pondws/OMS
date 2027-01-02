import { isDeepStrictEqual } from "node:util"

import type {
  OrderChannel,
  OrderFulfillment,
  OrderItemType,
  OrderStatus,
  Prisma,
  UserRole,
} from "../../../generated/prisma/client"
import { hasPermission, type PermissionLevel } from "../../permissions"
import { formatBaht } from "../../utils/format-baht"
import { formatThaiDateTime } from "../../utils/thai-day"

type Decimal = Prisma.Decimal

/** สถานะที่ไม่อยู่ในนี้แก้เนื้อหาไม่ได้ */
const EDIT_LEVELS: Partial<Record<OrderStatus, PermissionLevel>> = {
  PENDING: "edit",
  CONFIRMED: "edit",
  IN_PRODUCTION: "manage",
}

export type EditAccess = {
  isAllowed: boolean
  /** แก้ไม่ได้อีกแล้วไม่ว่าใครหรือเมื่อไร */
  isFinal: boolean
  /** คนที่มีสิทธิ์มากกว่าทำได้ */
  isRoleLow: boolean
  blocker: string | null
}

const blocked = (blocker: string, kind: Partial<EditAccess> = {}): EditAccess => ({
  isAllowed: false,
  isFinal: false,
  isRoleLow: false,
  blocker,
  ...kind,
})

type AccessFacts = { status: OrderStatus; role: UserRole; isCustomerErased: boolean }

const accessOf = (
  { status, role, isCustomerErased }: AccessFacts,
  levels: typeof EDIT_LEVELS,
  action: string,
): EditAccess => {
  if (status === "COMPLETED" || status === "CANCELLED") {
    return blocked(`ออเดอร์นี้จบแล้ว จึง${action}ไม่ได้`, { isFinal: true })
  }
  // ลบลูกค้าซ้ำไม่ได้ ข้อมูลส่วนตัวที่กรอกหลังจากนั้นจึงไม่มีทางถูกล้าง
  if (isCustomerErased) {
    return blocked(`ข้อมูลลูกค้าของออเดอร์นี้ถูกลบแล้ว จึง${action}ไม่ได้`, { isFinal: true })
  }
  const level = levels[status]
  if (!level) {
    return blocked("ตัดสต็อกไปแล้ว ผู้จัดการหรือแอดมินต้องย้อนสถานะเป็นกำลังผลิตก่อนจึงแก้ไขได้")
  }
  if (!hasPermission(role, "order", level)) {
    return blocked(
      level === "manage" ? `เริ่มผลิตแล้ว ต้องให้ผู้จัดการหรือแอดมิน${action}` : "คุณไม่มีสิทธิ์แก้ไขออเดอร์",
      { isRoleLow: true },
    )
  }
  return { isAllowed: true, isFinal: false, isRoleLow: false, blocker: null }
}

export const editAccess = (facts: AccessFacts) => accessOf(facts, EDIT_LEVELS, "แก้ไข")

/** ของที่พร้อมแล้วไม่ต้องทำใหม่ พนักงานจึงเลื่อนได้โดยไม่ต้องย้อนสถานะและคืนสต็อก */
export const rescheduleAccess = (facts: AccessFacts) =>
  accessOf(facts, { ...EDIT_LEVELS, READY: "edit" }, "เลื่อนนัด")

type LineComponent = {
  skuId: string
  name: string
  variantLabel: string | null
  /** ต่อ 1 เซ็ต */
  quantity: number
}

export type OrderLine = {
  /** null = รายการใหม่ */
  id: string | null
  type: OrderItemType
  name: string
  variantLabel: string | null
  details: string | null
  cakeMessage: string | null
  unitPrice: Decimal
  quantity: number
  imagePaths: string[]
  /** ของในเซ็ต ว่างเมื่อไม่ใช่เซ็ต */
  components: LineComponent[]
}

export type OrderContent<TLine extends OrderLine = OrderLine> = {
  channel: OrderChannel
  fulfillment: OrderFulfillment
  dueAt: Date
  customerId: string | null
  customerName: string | null
  customerPhone: string | null
  recipientName: string | null
  recipientPhone: string | null
  address: string | null
  postalCode: string | null
  discount: Decimal
  discountReason: string | null
  deliveryFee: Decimal
  allergyNote: string | null
  instructions: string | null
  lines: TLine[]
}

const CHANNEL_TEXT: Record<OrderChannel, string> = {
  STORE: "หน้าร้าน",
  PHONE: "โทรศัพท์",
  LINE: "LINE",
  FACEBOOK: "Facebook",
  INSTAGRAM: "Instagram",
  OTHER: "ช่องทางอื่น",
}

const FULFILLMENT_TEXT: Record<OrderFulfillment, string> = {
  PICKUP: "รับที่ร้าน",
  DELIVERY: "จัดส่ง",
}

const RECIPIENT_FIELDS = ["recipientName", "recipientPhone", "address", "postalCode"] as const

const when = (condition: boolean, text: string) => (condition ? [text] : [])

const changed = (label: string, before: string, after: string) =>
  when(before !== after, `${label}: ${before} เป็น ${after}`)

const customerChange = (before: OrderContent, after: OrderContent) => {
  if (before.customerId !== after.customerId) {
    if (before.customerId && after.customerId) return ["เปลี่ยนลูกค้า"]
    const text = (id: string | null) => (id ? "ลูกค้าในระบบ" : "ลูกค้าหน้าร้าน")
    return [`เปลี่ยนลูกค้า: ${text(before.customerId)} เป็น ${text(after.customerId)}`]
  }
  const isRenamed =
    before.customerName !== after.customerName || before.customerPhone !== after.customerPhone
  return when(isRenamed, "แก้ชื่อหรือเบอร์ของลูกค้าหน้าร้าน")
}

const discountChange = (before: OrderContent, after: OrderContent) =>
  before.discount.equals(after.discount)
    ? when(before.discountReason !== after.discountReason, "แก้เหตุผลของส่วนลด")
    : changed("ส่วนลด", formatBaht(before.discount), formatBaht(after.discount))

/**
 * ชื่อเค้กสั่งทำพนักงานพิมพ์เองและมักมีชื่อคน จึงเรียกด้วยลำดับแทน
 * เซ็ตเดียวกันที่เลือกต่างกันเป็นคนละรายการ จึงต้องบอกลำดับด้วย
 */
const lineLabel = ({ type, name, variantLabel }: OrderLine, index?: number) => {
  const position = index === undefined ? "" : `รายการที่ ${index + 1}`
  if (type === "CUSTOM") return `เค้กสั่งทำ${position}`
  if (type === "SET") return position ? `${name} (${position})` : name
  return variantLabel ? `${name} (${variantLabel})` : name
}

const priceText = ({ unitPrice, quantity }: OrderLine) => `${formatBaht(unitPrice)} × ${quantity}`

/** SKU เดียวกันอยู่ได้หลายกลุ่มในเซ็ต แต่ลูกค้าได้ของเท่าเดิมไม่ว่ามาจากกลุ่มไหน */
const mergeComponents = (components: LineComponent[]) => {
  const merged = new Map<string, LineComponent>()
  for (const component of components) {
    const quantity = (merged.get(component.skuId)?.quantity ?? 0) + component.quantity
    merged.set(component.skuId, { ...component, quantity })
  }
  return merged
}

/** ของใน 1 เซ็ตที่ต่างกัน ว่าง = ลูกค้าได้ของเหมือนเดิมทุกชิ้น */
export const componentChanges = (before: LineComponent[], after: LineComponent[]) => {
  const old = mergeComponents(before)
  const current = mergeComponents(after)
  const nameOf = ({ name, variantLabel }: LineComponent) =>
    variantLabel ? `${name} (${variantLabel})` : name
  return [
    ...[...old.values()].flatMap((component) => {
      const from = component.quantity
      const to = current.get(component.skuId)?.quantity ?? 0
      if (to === 0) return [`ลบ${nameOf(component)} ${from}`]
      return when(from !== to, `${to < from ? "ลด" : "เพิ่ม"}${nameOf(component)} ${from} เป็น ${to}`)
    }),
    ...[...current.values()].flatMap((component) =>
      when(!old.has(component.skuId), `เพิ่ม${nameOf(component)} ${component.quantity}`),
    ),
  ]
}

const lineChanges = (before: OrderLine, after: OrderLine) => [
  ...when(before.quantity !== after.quantity, `จำนวน ${before.quantity} เป็น ${after.quantity}`),
  ...when(
    !before.unitPrice.equals(after.unitPrice),
    `ราคา ${formatBaht(before.unitPrice)} เป็น ${formatBaht(after.unitPrice)}`,
  ),
  // ชื่อเค้กสั่งทำมักมีชื่อคน จึงบอกได้เฉพาะชื่อเซ็ต
  ...when(before.name !== after.name, after.type === "SET" ? `ชื่อเป็น ${after.name}` : "แก้ชื่อ"),
  ...componentChanges(before.components, after.components),
  ...when(before.details !== after.details, "แก้รายละเอียด"),
  ...when(before.cakeMessage !== after.cakeMessage, "แก้ข้อความบนเค้ก"),
  ...when(!isDeepStrictEqual(before.imagePaths, after.imagePaths), "แก้รูปตัวอย่าง"),
]

const itemChanges = (before: OrderLine[], after: OrderLine[]) => {
  const saved = before.map((line, index) => ({
    line,
    index,
    next: after.find(({ id }) => id === line.id),
  }))
  const keptIds = saved.flatMap(({ line, next }) => (next ? [line.id] : []))
  const nextIds = after.flatMap(({ id }) => id ?? [])
  return [
    ...saved.flatMap(({ line, index, next }) => {
      if (!next) return [`ลบ${lineLabel(line, index)} ${priceText(line)}`]
      const changes = lineChanges(line, next)
      return changes.length ? [`${lineLabel(line, index)}: ${changes.join(", ")}`] : []
    }),
    ...after.flatMap((line) => (line.id ? [] : [`เพิ่ม${lineLabel(line)} ${priceText(line)}`])),
    ...when(!isDeepStrictEqual(keptIds, nextIds), "เปลี่ยนลำดับรายการ"),
  ]
}

/**
 * สิ่งที่เปลี่ยนสำหรับประวัติออเดอร์ ไม่มีอะไรเปลี่ยนได้ว่าง ทุกช่องของ `OrderContent` จึงต้องถูกเทียบ
 * ห้ามใส่ข้อมูลส่วนตัว เพราะการลบลูกค้าล้างเฉพาะบันทึกภายในและเหตุผลที่เลื่อนนัด
 */
export const describeOrderChanges = (before: OrderContent, after: OrderContent) => {
  const isFulfillmentSame = before.fulfillment === after.fulfillment
  const isRecipientChanged = RECIPIENT_FIELDS.some((field) => before[field] !== after[field])
  return [
    ...customerChange(before, after),
    ...changed("ช่องทาง", CHANNEL_TEXT[before.channel], CHANNEL_TEXT[after.channel]),
    ...when(before.allergyNote !== after.allergyNote, "แก้ข้อมูลแพ้อาหารที่แจ้งในออเดอร์"),
    ...itemChanges(before.lines, after.lines),
    ...when(before.instructions !== after.instructions, "แก้คำขอพิเศษ"),
    ...when(
      before.dueAt.getTime() !== after.dueAt.getTime(),
      `วันรับ: ${formatThaiDateTime(before.dueAt)} เป็น ${formatThaiDateTime(after.dueAt)}`,
    ),
    ...changed("วิธีรับ", FULFILLMENT_TEXT[before.fulfillment], FULFILLMENT_TEXT[after.fulfillment]),
    ...when(isFulfillmentSame && isRecipientChanged, "แก้ผู้รับหรือที่อยู่จัดส่ง"),
    ...changed("ค่าส่ง", formatBaht(before.deliveryFee), formatBaht(after.deliveryFee)),
    ...discountChange(before, after),
  ]
}

export const editNote = (changes: string[], totalBefore: Decimal, totalAfter: Decimal) => {
  const total = totalBefore.equals(totalAfter)
    ? `ยอดรวม: ${formatBaht(totalAfter)} เท่าเดิม`
    : `ยอดรวม: ${formatBaht(totalBefore)} เป็น ${formatBaht(totalAfter)}`
  return [...changes, total].join("\n")
}
