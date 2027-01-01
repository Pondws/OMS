import { randomUUID } from "node:crypto"
import { beforeAll, beforeEach, describe, expect, it } from "vitest"

import {
  DEADLOCK_MESSAGE,
  imagePath,
  login,
  prisma,
  productBody,
  resetShop,
  ROUNDS_TIMEOUT,
} from "./helpers/db"

const PATH = "/api/v1/product-categories"
const ROUNDS = 8

let agent: Awaited<ReturnType<typeof login>>["agent"]

beforeAll(async () => {
  ;({ agent } = await login())
})
beforeEach(resetShop)

const add = async (name: string, data: { parentId?: string; status?: "INACTIVE" } = {}) =>
  (await prisma.productCategory.create({ data: { name, ...data } })).id
const addProduct = (categoryId: string, deletedAt: Date | null = null) => {
  const name = randomUUID()
  return prisma.product.create({ data: { name, slug: name, categoryId, deletedAt } })
}
const createProduct = (categoryId: string) => {
  const code = randomUUID()
  return agent.post("/api/v1/products").send(
    productBody(categoryId, {
      slug: code,
      skus: [{ sku: code, price: "350.00", initialStock: 7 }],
      images: [{ path: imagePath(), sortOrder: 0 }],
    }),
  )
}
const remove = (id: string, moveTo?: string) => agent.delete(`${PATH}/${id}`).query({ moveTo })
const setStatus = (id: string, status: string) =>
  agent.patch(`${PATH}/${id}/status`).send({ status })

/** ข้อมูลทั้งหมดที่การลบหมวดอาจทำหายหรือเปลี่ยนได้ */
const snapshot = async () => ({
  categories: await prisma.productCategory.findMany({ orderBy: { id: "asc" } }),
  products: await prisma.product.findMany({
    orderBy: { id: "asc" },
    include: {
      tags: true,
      images: true,
      skus: { include: { stockMovements: true } },
    },
  }),
})

describe("DELETE /product-categories/:id?moveTo", () => {
  it("ย้ายสินค้าทุกชิ้นรวมที่ลบแล้ว โดย SKU สต็อก รูป และแท็กอยู่ครบ แล้วลบหมวด", async () => {
    const [from, to, other] = [await add("เก่า"), await add("ใหม่"), await add("อื่น")]
    const tag = await prisma.productTag.create({ data: { name: "ขายดี" } })
    const live = (await createProduct(from).expect(201)).body.data.id
    await prisma.product.update({ where: { id: live }, data: { tags: { connect: tag } } })
    const deleted = (await createProduct(from).expect(201)).body.data.id
    await prisma.product.update({ where: { id: deleted }, data: { deletedAt: new Date() } })
    await addProduct(to)
    const untouched = await addProduct(other)
    const before = await snapshot()

    await remove(from, to).expect(204)

    const after = await snapshot()
    expect(after.categories).toEqual(before.categories.filter(({ id }) => id !== from))
    expect(after.products).toEqual(
      before.products.map((product) =>
        product.categoryId === from
          ? { ...product, categoryId: to, updatedAt: expect.any(Date) }
          : product,
      ),
    )
    const moved = after.products.filter(({ id }) => id === live || id === deleted)
    expect(moved.map(({ skus }) => [skus[0].stock, skus[0].stockMovements.length])).toEqual([
      [7, 1],
      [7, 1],
    ])
    expect(after.products.find(({ id }) => id === untouched.id)?.categoryId).toBe(other)

    const { data } = (await agent.get(PATH).expect(200)).body
    expect(data.find(({ id }: { id: string }) => id === to).productCount).toBe(2)
  })

  it("วันที่แก้ไขของสินค้าที่ย้ายเปลี่ยน เพราะหมวดเป็นข้อมูลของสินค้าเอง", async () => {
    const [from, to] = [await add("เก่า"), await add("ใหม่")]
    const old = new Date("2026-01-01")
    const { id } = await addProduct(from)
    await prisma.product.update({ where: { id }, data: { updatedAt: old } })

    await remove(from, to).expect(204)

    const product = await prisma.product.findUniqueOrThrow({ where: { id } })
    expect(product.updatedAt.getTime()).toBeGreaterThan(old.getTime())
  })

  it("ย้ายได้ทั้งไปหมวดย่อยและจากหมวดย่อยไปหมวดหลักของมัน และ id เป็นตัวพิมพ์ใหญ่ได้", async () => {
    const [from, main] = [await add("เก่า"), await add("หลัก")]
    const sub = await add("ย่อย", { parentId: main })
    const { id } = await addProduct(from)
    const categoryOf = async () => (await prisma.product.findUnique({ where: { id } }))?.categoryId

    await remove(from.toUpperCase(), sub.toUpperCase()).expect(204)
    expect(await categoryOf()).toBe(sub)
    await remove(sub, main).expect(204)
    expect(await categoryOf()).toBe(main)
  })

  describe.each([
    ["มีสินค้า", true],
    ["ไม่มีสินค้า", false],
  ])("ปลายทางผิด หมวด%s", (_name, hasProducts) => {
    it("ตอบ 400 ที่ช่อง moveTo และไม่มีอะไรเปลี่ยน", async () => {
      const from = await add("เก่า")
      const closed = await add("ปิด", { status: "INACTIVE" })
      const underClosed = await add("ย่อยของที่ปิด", { parentId: closed })
      if (hasProducts) {
        await createProduct(from).expect(201)
        await addProduct(from, new Date())
      }
      const before = await snapshot()

      const self = "หมวดปลายทางต้องไม่ใช่หมวดที่กำลังลบ"
      const malformed = "หมวดปลายทางไม่ถูกต้อง"
      for (const [id, moveTo, message] of [
        [from, randomUUID(), "ไม่พบหมวดปลายทางนี้"],
        [from, from, self],
        [from, from.toUpperCase(), self],
        [from.toUpperCase(), from, self],
        [from, closed, "หมวดปลายทางถูกปิดใช้งาน"],
        [from, underClosed, "หมวดหลักของหมวดปลายทางถูกปิดใช้งาน"],
        [from, "abc", malformed],
        [from, "", malformed],
      ]) {
        const res = await remove(id, moveTo).expect(400)
        expect(res.body.errors).toEqual([{ field: "moveTo", message }])
      }
      const target = await add("ใหม่")
      await agent.delete(`${PATH}/${from}?moveTo=${target}&moveTo=${target}`).expect(400)
      await agent.delete(`${PATH}/${from}?moveto=${target}`).expect(400)
      await prisma.productCategory.delete({ where: { id: target } })

      expect(await snapshot()).toEqual(before)
    })
  })

  it("ไม่มีสินค้าแต่ส่งปลายทางที่ถูกต้อง ลบได้", async () => {
    const [from, to] = [await add("เก่า"), await add("ใหม่")]
    await remove(from, to).expect(204)
    expect(await prisma.productCategory.count()).toBe(1)
  })

  it("ไม่ส่ง moveTo และมีสินค้าตอบ 409 ที่ช่อง moveTo และไม่มีอะไรเปลี่ยน", async () => {
    const [live, onlyDeleted] = [await add("มีสินค้า"), await add("เหลือที่ลบแล้ว")]
    await addProduct(live)
    await addProduct(onlyDeleted, new Date())
    const before = await snapshot()

    for (const [id, message] of [
      [live, "ยังมีสินค้าใช้หมวดหมู่นี้อยู่"],
      [onlyDeleted, "ลบไม่ได้ เพราะยังมีสินค้าที่ลบไปแล้วผูกกับหมวดหมู่นี้"],
    ]) {
      const res = await remove(id).expect(409)
      expect(res.body).toEqual({ message, errors: [{ field: "moveTo", message }] })
    }
    expect(await snapshot()).toEqual(before)
  })

  it("ตรวจหมวดก่อนปลายทาง: ไม่พบหมวดตอบ 404 มีหมวดย่อยตอบ 409", async () => {
    const [main, to] = [await add("หลัก"), await add("ใหม่")]
    const sub = await add("ย่อย", { parentId: main })
    await addProduct(main)
    await addProduct(sub)
    const before = await snapshot()

    const missing = randomUUID()
    for (const moveTo of [to, missing, undefined]) {
      expect((await remove(missing, moveTo).expect(404)).body.message).toBe("ไม่พบหมวดหมู่นี้")
    }
    for (const moveTo of [to, main, sub, missing, undefined]) {
      const res = await remove(main, moveTo).expect(409)
      expect(res.body).toEqual({ message: "ต้องย้ายหรือลบหมวดย่อยก่อน" })
    }
    expect(await snapshot()).toEqual(before)
  })
})

describe("ย้ายสินค้าแล้วลบ พร้อมกับคำขออื่น", { timeout: ROUNDS_TIMEOUT }, () => {
  /** วนหลายรอบ เพราะรอบเดียวอาจบังเอิญทำงานต่อกันพอดี */
  const repeat = async (run: (round: number) => Promise<void>) => {
    for (let round = 0; round < ROUNDS; round++) await run(round)
  }

  it("สร้างสินค้าในหมวดที่กำลังลบ สินค้าที่สร้างสำเร็จไปอยู่ปลายทางทุกชิ้น", async () => {
    const to = await add("ปลายทาง")
    await repeat(async (round) => {
      const from = await add(`a${round}`)
      const existing = await addProduct(from)
      const [removed, ...created] = await Promise.all([
        remove(from, to),
        ...Array.from({ length: 4 }, () => createProduct(from)),
      ])

      expect(removed.status).toBe(204)
      for (const { status, body } of created) {
        expect(status).toBeOneOf([201, 400, 409])
        expect(body.message).not.toBe(DEADLOCK_MESSAGE)
      }
      const ids = created.filter(({ status }) => status === 201).map(({ body }) => body.data.id)
      const saved = await prisma.product.findMany({ where: { id: { in: [existing.id, ...ids] } } })
      expect(saved.map(({ categoryId }) => categoryId)).toEqual([to, ...ids.map(() => to)])
    })
  })

  it("รอสินค้าที่กำลังบันทึกอยู่ แล้วย้ายไปด้วย", async () => {
    const [from, to] = [await add("เก่า"), await add("ใหม่")]
    const name = randomUUID()
    let removing!: Promise<{ status: number }>

    await prisma.$transaction(async (tx) => {
      await tx.product.create({ data: { name, slug: name, categoryId: from } })
      removing = remove(from, to).then((res) => res)
      await new Promise((resolve) => setTimeout(resolve, 300))
    })

    expect((await removing).status).toBe(204)
    expect((await prisma.product.findUnique({ where: { slug: name } }))?.categoryId).toBe(to)
  })

  it("ปลายทางถูกปิดพร้อมกัน ย้ายครบหรือไม่เปลี่ยนเลย", async () => {
    await repeat(async (round) => {
      const [from, to] = [await add(`a${round}`), await add(`b${round}`)]
      const { id } = await addProduct(from)
      const [removed, closed] = await Promise.all([remove(from, to), setStatus(to, "INACTIVE")])

      expect(closed.status).toBe(200)
      expect(removed.status).toBeOneOf([204, 400])
      const isMoved = removed.status === 204
      expect((await prisma.product.findUnique({ where: { id } }))?.categoryId).toBe(
        isMoved ? to : from,
      )
      expect(await prisma.productCategory.count({ where: { id: from } })).toBe(isMoved ? 0 : 1)
    })
  })

  it("หมวดหลักของปลายทางถูกปิดพร้อมกัน ย้ายครบหรือไม่เปลี่ยนเลย", async () => {
    await repeat(async (round) => {
      const [from, main] = [await add(`a${round}`), await add(`b${round}`)]
      const to = await add(`c${round}`, { parentId: main })
      const products = [await addProduct(from), await addProduct(from, new Date())]
      const [removed, closed] = await Promise.all([remove(from, to), setStatus(main, "INACTIVE")])

      expect(closed.status).toBe(200)
      expect(removed.status).toBeOneOf([204, 400])
      const isMoved = removed.status === 204
      const saved = await prisma.product.findMany({
        where: { id: { in: products.map(({ id }) => id) } },
      })
      expect(saved.map(({ categoryId }) => categoryId)).toEqual(
        products.map(() => (isMoved ? to : from)),
      )
      const remaining = await prisma.productCategory.findMany({
        where: { id: { in: [from, to] } },
      })
      expect(remaining.map(({ id }) => id).sort()).toEqual(isMoved ? [to] : [from, to].sort())
    })
  })

  it("ปลายทางถูกลบพร้อมกัน หรือลบสลับกัน สำเร็จแค่คำขอเดียวและสินค้าอยู่ครบ", async () => {
    await repeat(async (round) => {
      const [a, b] = [await add(`a${round}`), await add(`b${round}`)]
      await addProduct(a)
      const isSwapping = round % 2 === 1
      if (isSwapping) await addProduct(b)

      const [first, second] = await Promise.all([
        remove(a, b),
        remove(b, isSwapping ? a : undefined),
      ])

      expect([
        [204, isSwapping ? 400 : 409],
        [400, 204],
      ]).toContainEqual([first.status, second.status])
      const remaining = first.status === 204 ? b : a
      expect(await prisma.product.count({ where: { categoryId: remaining } })).toBe(
        isSwapping ? 2 : 1,
      )
    })
  })
})
