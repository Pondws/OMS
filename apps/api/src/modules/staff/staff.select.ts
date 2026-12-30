import { Prisma } from "../../../generated/prisma/client"

/** ห้ามเพิ่ม accounts หรือ sessions เพราะมีรหัสผ่านและ token */
export const staffSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  status: true,
  createdAt: true,
} satisfies Prisma.UserSelect
