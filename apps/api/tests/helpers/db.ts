import { randomUUID } from "node:crypto"
import request from "supertest"

import app from "../../src/app"
import { auth } from "../../src/lib/auth"
import { prisma } from "../../src/lib/prisma"

export { prisma }

export const resetShop = () =>
  prisma.$executeRaw`
    TRUNCATE product, product_category, product_tag, variant_attribute CASCADE
  `

/** สร้างผู้ใช้แล้วล็อกอินผ่าน API จริง */
export const login = async () => {
  const id = randomUUID()
  const email = `${id}@example.com`
  const password = randomUUID()
  const { password: passwordContext } = await auth.$context

  await prisma.user.create({
    data: {
      id,
      email,
      name: "ผู้ทดสอบ",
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
  return { agent, userId: id }
}

export const createCategory = (name = "เค้ก") => prisma.productCategory.create({ data: { name } })

export const imagePath = () => `products/${randomUUID()}.webp`

export const categoryImagePath = () => `product-categories/${randomUUID()}.webp`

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
