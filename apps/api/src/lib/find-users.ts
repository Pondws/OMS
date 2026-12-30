import { prisma } from "./prisma"

/** created_by_id ไม่มี foreign key ผู้ใช้จึงอาจไม่มีอยู่แล้ว */
export const findUsers = async (userIds: (string | null)[]) => {
  const ids = [...new Set(userIds.filter((id) => id !== null))]
  const users = await prisma.user.findMany({
    where: { id: { in: ids } },
    select: { id: true, name: true },
  })
  return new Map(users.map((user) => [user.id, user]))
}
