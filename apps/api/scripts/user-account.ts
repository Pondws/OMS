import { UserRole } from "../generated/prisma/client"
import { prisma } from "../src/lib/prisma"

const NOT_FOUND = "ไม่พบผู้ใช้อีเมลนี้"

export const setUserRole = (email: string, role: UserRole) =>
  prisma.$transaction(async (tx) => {
    // ล็อกแอดมินทุกคนก่อนนับ ไม่งั้นการลด role สองคนพร้อมกันจะผ่านทั้งคู่
    const admins = await tx.$queryRaw<{ email: string }[]>`
      SELECT email FROM "user"
      WHERE role = 'ADMIN' AND status = 'ACTIVE'
      ORDER BY id
      FOR UPDATE
    `
    if (role !== "ADMIN" && admins.length === 1 && admins[0].email === email) {
      throw new Error("เปลี่ยนไม่ได้ เพราะเป็นแอดมินที่ใช้งานได้คนสุดท้าย ให้ตั้งแอดมินคนอื่นก่อน")
    }

    const { count } = await tx.user.updateMany({ where: { email }, data: { role } })
    if (count === 0) throw new Error(NOT_FOUND)
  })

export const resetUserPassword = (email: string, passwordHash: string) =>
  prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({ where: { email }, select: { id: true } })
    if (!user) throw new Error(NOT_FOUND)

    const { count } = await tx.account.updateMany({
      where: { userId: user.id, providerId: "credential" },
      data: { password: passwordHash },
    })
    if (count === 0) throw new Error("บัญชีนี้ไม่ได้ล็อกอินด้วยรหัสผ่าน")

    await tx.session.deleteMany({ where: { userId: user.id } })
  })
