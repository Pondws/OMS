import { Prisma, Status, UserRole } from "../../../generated/prisma/client"
import { AppError } from "../../errors/app-error"
import { prisma } from "../../lib/prisma"
import { hasPermission } from "../../permissions"
import { staffSelect } from "./staff.select"

type AccountChange = { role: UserRole } | { status: Status }

const removesAdmin = (change: AccountChange) =>
  "role" in change ? change.role !== "ADMIN" : change.status === "INACTIVE"

/** อ่านสิทธิ์ซ้ำ เพราะผู้ทำอาจเพิ่งถูกลดสิทธิ์หรือปิดบัญชีระหว่างรอล็อก */
const assertCanManage = async (tx: Prisma.TransactionClient, actorId: string) => {
  const actor = await tx.user.findUnique({
    where: { id: actorId },
    select: { role: true, status: true },
  })
  if (actor?.status !== "ACTIVE" || !hasPermission(actor.role, "staff", "manage")) {
    throw new AppError(403, "คุณไม่มีสิทธิ์ทำรายการนี้")
  }
}

/** ทางเดียวที่ใช้เปลี่ยน role หรือสถานะบัญชี `actorId` ไม่มีเมื่อเรียกจากคำสั่งบนเครื่องผู้ดูแล */
export const changeAccount = (accountId: string, change: AccountChange, actorId?: string) =>
  prisma.$transaction(async (tx) => {
    // PostgreSQL ไม่สนตัวพิมพ์ของ uuid แต่การเทียบด้านล่างสน ถ้าไม่แปลงจะข้ามกฎได้ด้วยตัวพิมพ์ใหญ่
    const id = accountId.toLowerCase()
    if (id === actorId) throw new AppError(409, "เปลี่ยนตำแหน่งหรือสถานะของตัวเองไม่ได้")

    // ล็อกแอดมินทุกคนก่อนนับ ไม่งั้นการลดสิทธิ์สองคนพร้อมกันจะผ่านทั้งคู่
    const admins = await tx.$queryRaw<{ id: string }[]>`
      SELECT id FROM "user"
      WHERE role = 'ADMIN' AND status = 'ACTIVE'
      ORDER BY id
      FOR UPDATE
    `
    if (actorId) await assertCanManage(tx, actorId)
    if (removesAdmin(change) && admins.length === 1 && admins[0].id === id) {
      throw new AppError(409, "เปลี่ยนไม่ได้ เพราะเป็นแอดมินที่ใช้งานได้คนสุดท้าย ให้ตั้งแอดมินคนอื่นก่อน")
    }

    const current = await tx.user.findUnique({ where: { id }, select: { status: true } })
    if (!current) throw new AppError(404, "ไม่พบบัญชีนี้")

    // ตอนเปิดอีกครั้งก็ต้องลบ เพราะการล็อกอินที่สวนกับตอนปิดบัญชีอาจทิ้ง session ไว้
    if ("status" in change && (change.status === "INACTIVE" || current.status === "INACTIVE")) {
      await tx.session.deleteMany({ where: { userId: id } })
    }
    return tx.user.update({ where: { id }, data: change, select: staffSelect })
  })
