import { UserRole } from "../generated/prisma/client"
import { prisma } from "../src/lib/prisma"
import { changeAccount } from "../src/modules/staff/change-account"

const NOT_FOUND = "ไม่พบผู้ใช้อีเมลนี้"

export const setUserRole = async (email: string, role: UserRole) => {
  const user = await prisma.user.findUnique({ where: { email }, select: { id: true } })
  if (!user) throw new Error(NOT_FOUND)
  await changeAccount(user.id, { role })
}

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
