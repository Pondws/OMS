import { Prisma } from "../../../generated/prisma/client"
import { thaiText } from "../../utils/sorting"

export const staffSort = {
  name: thaiText(Prisma.sql`"user".name`),
  role: Prisma.sql`"user".role`,
  status: Prisma.sql`"user".status`,
  createdAt: Prisma.sql`"user".created_at`,
}
