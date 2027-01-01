import { setTimeout as sleep } from "node:timers/promises"
import { afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest"

import {
  createCategory,
  login,
  prisma,
  productBody,
  resetShop,
  waitUntilBlocked,
} from "./helpers/db"

const TIMEOUT_MS = 300

let agent: Awaited<ReturnType<typeof login>>["agent"]

beforeAll(async () => {
  ;({ agent } = await login())
})
beforeEach(resetShop)
afterEach(() => vi.restoreAllMocks())

it("สร้างสินค้าขณะที่หมวดถูกล็อกจนหมดเวลา ตอบ 503 ให้ลองใหม่ และไม่มีอะไรถูกบันทึก", async () => {
  const category = await createCategory()
  const transaction = prisma.$transaction.bind(prisma)

  const res = await transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM product_category WHERE id = ${category.id}::uuid FOR UPDATE`

    // ย่อเวลาของ transaction ในคำขอ ไม่งั้นต้องรอครบ 5 วินาทีของ Prisma
    vi.spyOn(prisma, "$transaction").mockImplementation(((run: Parameters<typeof transaction>[0]) =>
      transaction(run, { timeout: TIMEOUT_MS })) as never)
    const request = agent
      .post("/api/v1/products")
      .send(productBody(category.id))
      .then((response) => response)
    await waitUntilBlocked()
    await sleep(TIMEOUT_MS * 2)
    return { request }
  })
  const { status, body } = await res.request

  expect({ status, body }).toEqual({
    status: 503,
    body: { message: "ระบบใช้เวลานานเกินไป กรุณาลองใหม่" },
  })
  expect(await prisma.product.count()).toBe(0)
})
