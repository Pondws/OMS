import type { Prisma } from "../../../generated/prisma/client"

type Decimal = Prisma.Decimal

/** `null` = ฐานเป็น 0 หรือติดลบ จึงคิดเป็นเปอร์เซ็นต์ไม่ได้ */
export const percentOf = (value: Decimal, base: Decimal) =>
  base.lte(0) ? null : value.div(base).times(100).toDecimalPlaces(1).toNumber()

export const moneyChange = (current: Decimal, previous: Decimal) => {
  const difference = current.minus(previous)
  return { difference: difference.toFixed(2), percent: percentOf(difference, previous) }
}
