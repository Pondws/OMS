import { randomUUID } from "node:crypto"
import { setTimeout as sleep } from "node:timers/promises"
import request from "supertest"

import { UserRole } from "../../generated/prisma/client"
import app from "../../src/app"
import { toAppError } from "../../src/errors/prisma-error"
import { auth } from "../../src/lib/auth"
import { prisma } from "../../src/lib/prisma"

export { prisma }

/**
 * ใช้กับเทสต์ที่ส่งคำขอพร้อมกันหลายรอบ แต่ละข้อใช้ 250–900 คำสั่งฐานข้อมูล ปกติ 1–3 วินาที
 * ตอนเครื่องรันงานอื่นอยู่ช้าลงได้ 5 เท่า จากการประมวลผล ไม่ใช่จากการรอล็อก
 */
export const ROUNDS_TIMEOUT = 20_000

/** PostgreSQL ยกเลิกคำขอที่รอกันเป็นวงหลัง 1 วินาที จึงได้ 409 ซึ่งต้องแยกจาก 409 ที่ยอมรับได้ */
export const DEADLOCK_MESSAGE = "มีคนบันทึกข้อมูลที่เกี่ยวข้องพร้อมกัน กรุณาลองใหม่"

export const resetShop = () =>
  prisma.$executeRaw`
    TRUNCATE product, product_category, product_tag, product_set, variant_attribute, customer, "order"
    RESTART IDENTITY CASCADE
  `

/** error ที่ผู้ใช้จะเห็นเมื่อฐานข้อมูลปฏิเสธการบันทึก */
export const errorOf = async (write: Promise<unknown>) => {
  const error = await write.then(
    () => undefined,
    (e: unknown) => e,
  )
  const appError = toAppError(error)
  return appError && { status: appError.statusCode, message: appError.message }
}

/** สร้างผู้ใช้แล้วล็อกอินผ่าน API จริง */
export const login = async (role: UserRole = "ADMIN") => {
  const id = randomUUID()
  const email = `${id}@example.com`
  const password = randomUUID()
  const { password: passwordContext } = await auth.$context

  await prisma.user.create({
    data: {
      id,
      email,
      name: "ผู้ทดสอบ",
      role,
      accounts: {
        create: {
          accountId: id,
          providerId: "credential",
          password: await passwordContext.hash(password),
        },
      },
    },
  })

  const agent = request.agent(app)
  await agent.post("/api/auth/sign-in/email").send({ email, password }).expect(200)
  return { agent, userId: id, email, password }
}

export const createCategory = (name = "เค้ก") => prisma.productCategory.create({ data: { name } })

export const imagePath = () => `products/${randomUUID()}.webp`

export const categoryImagePath = () => `product-categories/${randomUUID()}.webp`

export const setImagePath = () => `product-sets/${randomUUID()}.webp`

const CHOCOLATE_IMAGE = imagePath()

export const productBody = (categoryId: string, overrides: Record<string, unknown> = {}) => ({
  name: "เค้กช็อกโกแลต",
  slug: "chocolate-cake",
  categoryId,
  skus: [{ sku: "CHOC-1", price: "350.00", initialStock: 10 }],
  images: [{ path: CHOCOLATE_IMAGE, sortOrder: 0 }],
  ...overrides,
})

export const createSku = async (stock: number, sku = "CHOC-1", createdAt?: Date) => {
  const category = await prisma.productCategory.upsert({
    where: { name: "เค้ก" },
    create: { name: "เค้ก" },
    update: {},
  })
  const product = await prisma.product.create({
    data: {
      name: sku,
      slug: sku.toLowerCase(),
      categoryId: category.id,
      createdAt,
      skus: { create: { sku, price: "350.00", stock } },
    },
    include: { skus: true },
  })
  return product.skus[0]
}

/** รอจนคำขออื่นติดล็อกของ transaction ที่เปิดอยู่ */
export const waitUntilBlocked = async (count = 1) => {
  for (let attempt = 0; attempt < 60; attempt++) {
    const [{ blocked }] = await prisma.$queryRaw<{ blocked: boolean }[]>`
      SELECT COUNT(*) >= ${count} AS blocked FROM pg_stat_activity
      WHERE datname = current_database() AND wait_event_type = 'Lock'
    `
    if (blocked) return
    await sleep(50)
  }
  throw new Error("ไม่มีคำขอที่ติดล็อก")
}
