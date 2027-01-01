import { beforeAll, beforeEach, describe, expect, it } from "vitest"

import { login, prisma, resetShop } from "./helpers/db"

let agent: Awaited<ReturnType<typeof login>>["agent"]

beforeAll(async () => {
  ;({ agent } = await login())
})
beforeEach(resetShop)

const OUTSIDE = new Date("2026-06-01T00:00:00Z")
const TIMES = [
  "2026-03-09T23:59:59.999+07:00",
  "2026-03-10T00:00:00.000+07:00",
  "2026-03-11T23:59:59.999+07:00",
  "2026-03-12T00:00:00.000+07:00",
]

describe.each(["/product-categories", "/variant-attributes"])("GET %s", (path) => {
  it.each(["createdAt", "updatedAt"])(
    "ช่วง %s ตัดวันตามเวลาไทย และรวมวันสุดท้ายทั้งวัน",
    async (dateType) => {
      const data = TIMES.map((time) => ({
        name: time,
        createdAt: OUTSIDE,
        updatedAt: OUTSIDE,
        [dateType]: new Date(time),
      }))
      await prisma.productCategory.createMany({ data })
      await prisma.variantAttribute.createMany({ data })
      const names = async (startDate: string, endDate: string) => {
        const query = { dateType, startDate, endDate }
        const res = await agent.get(`/api/v1${path}`).query(query).expect(200)
        return res.body.data.map(({ name }: { name: string }) => name).sort()
      }

      expect(await names("2026-03-10", "2026-03-11")).toEqual([TIMES[1], TIMES[2]])
      expect(await names("2026-03-10", "2026-03-10")).toEqual([TIMES[1]])
    },
  )
})
