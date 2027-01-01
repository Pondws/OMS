import { OrderStatus, Prisma, type UserRole } from "../../../generated/prisma/client"
import { hasPermission, type PermissionLevel } from "../../permissions"
import { formatBaht } from "../../utils/format-baht"
import { MAX_STOCK_QUANTITY } from "../inventory/inventory.schema"
import { moneySummary, type MoneyFields } from "./order.money"

export const ORDER_STATUS_TEXT: Record<OrderStatus, string> = {
  PENDING: "รอยืนยัน",
  CONFIRMED: "ยืนยันแล้ว",
  IN_PRODUCTION: "กำลังผลิต",
  READY: "พร้อมส่งหรือรับ",
  COMPLETED: "สำเร็จ",
  CANCELLED: "ยกเลิก",
}

type Condition = "DEPOSIT" | "NO_CUSTOM_CAKE" | "PAID"

export type Transition = {
  from: OrderStatus
  to: OrderStatus
  kind: "FORWARD" | "BACK" | "CANCEL"
  level: PermissionLevel
  /** ทำได้ด้วยสิทธิ์แก้ไขงานผลิตด้วย แม้ไม่มีสิทธิ์ออเดอร์ */
  isKitchen?: boolean
  needsReason?: boolean
  conditions?: Condition[]
  /** CHOOSE = ผู้ใช้เลือกว่าคืนสต็อกหรือเป็นของเสีย */
  stock?: "CUT" | "RETURN" | "CHOOSE"
}

/** ตารางสถานะทั้งหมด สถานะที่ไม่อยู่ในช่อง from เปลี่ยนต่อไม่ได้ */
export const TRANSITIONS: Transition[] = [
  { from: "PENDING", to: "CONFIRMED", kind: "FORWARD", level: "edit", conditions: ["DEPOSIT"] },
  { from: "CONFIRMED", to: "IN_PRODUCTION", kind: "FORWARD", level: "edit", isKitchen: true },
  {
    from: "CONFIRMED",
    to: "READY",
    kind: "FORWARD",
    level: "edit",
    isKitchen: true,
    conditions: ["NO_CUSTOM_CAKE"],
    stock: "CUT",
  },
  {
    from: "IN_PRODUCTION",
    to: "READY",
    kind: "FORWARD",
    level: "edit",
    isKitchen: true,
    stock: "CUT",
  },
  { from: "READY", to: "COMPLETED", kind: "FORWARD", level: "edit", conditions: ["PAID"] },
  { from: "CONFIRMED", to: "PENDING", kind: "BACK", level: "edit", needsReason: true },
  { from: "IN_PRODUCTION", to: "CONFIRMED", kind: "BACK", level: "manage", needsReason: true },
  {
    from: "READY",
    to: "IN_PRODUCTION",
    kind: "BACK",
    level: "manage",
    needsReason: true,
    stock: "RETURN",
  },
  { from: "PENDING", to: "CANCELLED", kind: "CANCEL", level: "edit", needsReason: true },
  { from: "CONFIRMED", to: "CANCELLED", kind: "CANCEL", level: "edit", needsReason: true },
  { from: "IN_PRODUCTION", to: "CANCELLED", kind: "CANCEL", level: "manage", needsReason: true },
  {
    from: "READY",
    to: "CANCELLED",
    kind: "CANCEL",
    level: "manage",
    needsReason: true,
    stock: "CHOOSE",
  },
]

export type StockLine = {
  skuId: string
  label: string
  /** จำนวนที่ต้องตัด หรือที่ตัดไปแล้วเมื่อออเดอร์พร้อมส่ง */
  quantity: number
  stock: number
  isDeleted: boolean
}

export type StatusFacts = MoneyFields & {
  role: UserRole
  /** เงินโอนที่ยังไม่มีใครตรวจ ไม่นับว่ารับแล้ว */
  pendingAmount: Prisma.Decimal
  hasCustomCake: boolean
  stockLines: StockLine[]
}

/** ROLE = คนที่มีสิทธิ์มากกว่าทำได้, STATE = ไม่ว่าใครก็ทำไม่ได้ในตอนนี้ */
type Blocker = { code: "ROLE" | "STATE"; message: string }

export type StatusStep = {
  to: OrderStatus
  kind: Transition["kind"]
  /** ขั้นถัดไปตามปกติ มีขั้นเดียวต่อสถานะ */
  isPrimary: boolean
  isAllowed: boolean
  blockers: Blocker[]
  /** สิ่งที่ควรรู้ก่อนกด */
  notices: string[]
  needs: ("REASON" | "STOCK_CHOICE")[]
  /** เงินที่ต้องคืนลูกค้าหลังยกเลิก ขั้นอื่นเป็น null */
  amountToReturn: Prisma.Decimal | null
}

export const formatStockLines = (lines: Pick<StockLine, "label" | "quantity">[]) =>
  lines.map(({ label, quantity }) => `${label} ${quantity} ชิ้น`).join(", ")

const unpaidMessage = ({ conditions = [] }: Transition, facts: StatusFacts) => {
  const { depositRequired, netReceived, outstanding } = moneySummary(facts)
  const depositMissing = depositRequired.minus(netReceived)
  const messages = [
    ...(conditions.includes("DEPOSIT") && depositMissing.gt(0)
      ? [`มัดจำยังขาด ${formatBaht(depositMissing)}`]
      : []),
    ...(conditions.includes("PAID") && outstanding.gt(0)
      ? [`ยังค้างชำระ ${formatBaht(outstanding)}`]
      : []),
  ]
  if (!messages.length) return
  const { pendingAmount } = facts
  return pendingAmount.gt(0)
    ? `${messages.join(" ")} มีสลิปรอตรวจ ${formatBaht(pendingAmount)} ซึ่งยังไม่นับ`
    : messages.join(" ")
}

const stateBlockers = (
  { conditions = [], stock }: Transition,
  { hasCustomCake, stockLines }: StatusFacts,
) => {
  const live = stockLines.filter(({ isDeleted }) => !isDeleted)
  const short = live.filter((line) => line.stock < line.quantity)
  // ของเสียก็ติดด้วย เพราะบันทึกคืนก่อนแล้วค่อยตัดออก
  const over = live.filter((line) => line.stock + line.quantity > MAX_STOCK_QUANTITY)
  return [
    ...(conditions.includes("NO_CUSTOM_CAKE") && hasCustomCake ? ["มีเค้กสั่งทำ ต้องเริ่มผลิตก่อน"] : []),
    ...(stock === "CUT" && short.length
      ? [
          `สต็อกไม่พอ: ${short
            .map(
              (s) => `${s.label} ขาด ${s.quantity - s.stock} ชิ้น (ต้องใช้ ${s.quantity} มี ${s.stock})`,
            )
            .join(", ")} ต้องรับของเข้าสต็อกก่อน`,
        ]
      : []),
    ...((stock === "RETURN" || stock === "CHOOSE") && over.length
      ? [
          `คืนแล้วสต็อกจะเกิน ${MAX_STOCK_QUANTITY.toLocaleString("en-US")} ชิ้น: ${over
            .map((o) => `${o.label} ต้องคืน ${o.quantity} ชิ้น มีอยู่ ${o.stock.toLocaleString("en-US")}`)
            .join(", ")} ต้องปรับสต็อกลงก่อน`,
        ]
      : []),
  ]
}

const STOCK_NOTICES = {
  CUT: { live: "จะตัดสต็อก", deleted: "จะไม่ตัดสต็อก" },
  RETURN: { live: "จะคืนสต็อก", deleted: "จะไม่คืนสต็อก" },
  CHOOSE: { live: "ตัดสต็อกไปแล้ว", deleted: "จะไม่คืนสต็อก" },
}

const stockNotices = ({ stock }: Transition, lines: StockLine[]) => {
  if (!stock) return []
  const live = lines.filter(({ isDeleted }) => !isDeleted)
  const deleted = lines.filter(({ isDeleted }) => isDeleted)
  const text = STOCK_NOTICES[stock]
  return [
    ...(live.length ? [`${text.live}: ${formatStockLines(live)}`] : []),
    ...(deleted.length
      ? [`${text.deleted}ของ ${formatStockLines(deleted)} เพราะสินค้าถูกลบไปแล้ว`]
      : []),
  ]
}

const isPrimary = ({ from, to, kind }: Transition, { hasCustomCake }: StatusFacts) => {
  if (kind !== "FORWARD") return false
  // ของหน้าร้านทำไว้แล้ว ปกติจึงข้ามขั้นผลิต
  if (from === "CONFIRMED") return to === (hasCustomCake ? "IN_PRODUCTION" : "READY")
  return true
}

const toStep = (transition: Transition, facts: StatusFacts): StatusStep => {
  const canManage = hasPermission(facts.role, "order", "manage")
  const unpaid = unpaidMessage(transition, facts)
  const isRoleLow =
    !hasPermission(facts.role, "order", transition.level) &&
    !(transition.isKitchen && hasPermission(facts.role, "production", "edit"))

  const roleMessages = isRoleLow
    ? [transition.level === "manage" ? "ต้องให้ผู้จัดการหรือแอดมินทำ" : "คุณไม่มีสิทธิ์แก้ไขออเดอร์"]
    : unpaid && !canManage
      ? [`${unpaid} ถ้าจะทำต่อต้องให้ผู้จัดการหรือแอดมินทำพร้อมเหตุผล`]
      : []
  const blockers: Blocker[] = [
    ...roleMessages.map((message) => ({ code: "ROLE" as const, message })),
    ...stateBlockers(transition, facts).map((message) => ({ code: "STATE" as const, message })),
  ]

  const isCancel = transition.kind === "CANCEL"
  const hasStockChoice =
    transition.stock === "CHOOSE" && facts.stockLines.some(({ isDeleted }) => !isDeleted)
  return {
    to: transition.to,
    kind: transition.kind,
    isPrimary: isPrimary(transition, facts),
    isAllowed: blockers.length === 0,
    blockers,
    notices: blockers.length
      ? []
      : [...(unpaid ? [unpaid] : []), ...stockNotices(transition, facts.stockLines)],
    needs: [
      ...(transition.needsReason || (unpaid && canManage) ? (["REASON"] as const) : []),
      ...(hasStockChoice ? (["STOCK_CHOICE"] as const) : []),
    ],
    amountToReturn: isCancel
      ? moneySummary({ ...facts, status: "CANCELLED" }).amountToReturn
      : null,
  }
}

export const findTransition = (from: OrderStatus, to: OrderStatus) =>
  TRANSITIONS.find((row) => row.from === from && row.to === to)

/** มีขั้นถัดไปที่ตัดหรือคืนสต็อก */
export const movesStockNext = (status: OrderStatus) =>
  TRANSITIONS.some(({ from, stock }) => from === status && stock)

export const statusSteps = (facts: StatusFacts) =>
  TRANSITIONS.filter(({ from }) => from === facts.status).map((row) => toStep(row, facts))

export const findStep = (facts: StatusFacts, to: OrderStatus) =>
  statusSteps(facts).find((step) => step.to === to)
