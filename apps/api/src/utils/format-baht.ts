import type { Prisma } from "../../generated/prisma/client"

export const formatBaht = (amount: Prisma.Decimal) => `฿${amount.toFixed(2)}`
