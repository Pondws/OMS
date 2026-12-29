import { randomUUID } from "node:crypto"
import { beforeAll, beforeEach, describe, expect, it } from "vitest"

import { createCategory, login, prisma, resetShop } from "./helpers/db"

let agent: Awaited<ReturnType<typeof login>>["agent"]

beforeAll(async () => {
  ;({ agent } = await login())
})
beforeEach(resetShop)

describe.each([
  ["/api/v1/product-categories", { slug: "a" }],
  ["/api/v1/product-tags", {}],
  [
    "/api/v1/variant-attributes",
    { code: "SIZE", options: [{ name: "S", code: "S", colorHex: null }] },
  ],
])("PATCH %s/:id/status", (path, extra) => {
  const body = { name: "ก", ...extra }

  it("เปลี่ยนเฉพาะสถานะ ชื่อคงเดิม", async () => {
    const created = await agent.post(path).send(body).expect(201)
    const url = `${path}/${created.body.data.id}`

    const res = await agent.patch(`${url}/status`).send({ status: "INACTIVE" }).expect(200)

    expect(res.body).toEqual({
      data: expect.objectContaining({ name: "ก", status: "INACTIVE" }),
    })
    const detail = await agent.get(url).expect(200)
    expect(detail.body.data).toMatchObject({ name: "ก", status: "INACTIVE" })
  })

  it("ค่าผิดตอบ 400 ไม่พบรายการตอบ 404", async () => {
    const created = await agent.post(path).send(body).expect(201)
    const url = `${path}/${created.body.data.id}/status`

    await agent.patch(url).send({}).expect(400)
    await agent.patch(url).send({ status: "DELETED" }).expect(400)
    await agent.patch(url).send({ status: "INACTIVE", name: "ข" }).expect(400)
    await agent.patch(`${path}/abc/status`).send({ status: "INACTIVE" }).expect(400)
    await agent.patch(`${path}/${randomUUID()}/status`).send({ status: "INACTIVE" }).expect(404)
  })
})

describe("DELETE /product-tags/:id", () => {
  const createTagWithProducts = async (deletedAts: (Date | null)[]) => {
    const category = await createCategory()
    const tag = await prisma.productTag.create({ data: { name: "ขายดี" } })
    for (const [index, deletedAt] of deletedAts.entries()) {
      await prisma.product.create({
        data: {
          name: `เค้ก ${index}`,
          slug: `cake-${index}`,
          deletedAt,
          categoryId: category.id,
          tags: { connect: { id: tag.id } },
        },
      })
    }
    return `/api/v1/product-tags/${tag.id}`
  }

  it("มีสินค้าใช้อยู่ตอบ 409 พร้อมจำนวน และไม่ลบ", async () => {
    const url = await createTagWithProducts([null, null, new Date()])

    const res = await agent.delete(url).expect(409)
    expect(res.body.message).toBe("มีสินค้า 2 ชิ้นใช้แท็กนี้อยู่")
    await agent.delete(url).query({ detach: "false" }).expect(409)
    await agent.delete(url).query({ detach: "maybe" }).expect(400)
    expect(await prisma.productTag.count()).toBe(1)
  })

  it("detach=true ลบแท็กโดยสินค้ายังอยู่ครบ", async () => {
    const url = await createTagWithProducts([null, null])

    await agent.delete(url).query({ detach: "true" }).expect(204)

    expect(await prisma.productTag.count()).toBe(0)
    expect(await prisma.product.count()).toBe(2)
  })

  it("เหลือแต่สินค้าที่ถูกลบแล้ว ลบแท็กได้เลย", async () => {
    const url = await createTagWithProducts([new Date()])
    await agent.delete(url).expect(204)
  })
})

describe("DELETE /product-categories/:id", () => {
  it("เหลือแต่สินค้าที่ถูกลบแล้ว ตอบ 409 พร้อมเหตุผลที่ต่างจากมีสินค้าใช้อยู่", async () => {
    const category = await createCategory()
    const data = { name: "เค้ก", slug: "cake", categoryId: category.id, deletedAt: new Date() }
    await prisma.product.create({ data })

    const res = await agent.delete(`/api/v1/product-categories/${category.id}`).expect(409)

    expect(res.body.message).toBe("ลบไม่ได้ เพราะยังมีสินค้าที่ลบไปแล้วผูกกับหมวดหมู่นี้")
    expect(await prisma.productCategory.count()).toBe(1)
  })
})

describe("DELETE /variant-attributes/:id", () => {
  const createAttributeWithProducts = async (deletedAts: (Date | null)[]) => {
    const category = await createCategory()
    const attribute = await prisma.variantAttribute.create({
      data: { name: "ขนาด", options: { create: { name: "1 ปอนด์", sortOrder: 1 } } },
    })
    for (const [index, deletedAt] of deletedAts.entries()) {
      await prisma.product.create({
        data: {
          name: `เค้ก ${index}`,
          slug: `cake-${index}`,
          deletedAt,
          categoryId: category.id,
          attributes: { create: { attributeId: attribute.id } },
        },
      })
    }
    return `/api/v1/variant-attributes/${attribute.id}`
  }

  const expectKept = async () => {
    expect(await prisma.variantAttribute.count()).toBe(1)
    expect(await prisma.variantOption.count()).toBe(1)
  }

  it("ไม่มีสินค้าใช้ ลบได้พร้อมตัวเลือก", async () => {
    const url = await createAttributeWithProducts([])

    await agent.delete(url).expect(204)

    expect(await prisma.variantAttribute.count()).toBe(0)
    expect(await prisma.variantOption.count()).toBe(0)
  })

  it("มีสินค้าใช้อยู่ตอบ 409 พร้อมจำนวนที่ไม่นับสินค้าที่ลบแล้ว", async () => {
    const url = await createAttributeWithProducts([null, null, new Date()])

    const res = await agent.delete(url).expect(409)

    expect(res.body.message).toBe("มีสินค้า 2 ชิ้นใช้คุณลักษณะนี้อยู่")
    await expectKept()
  })

  it("เหลือแต่สินค้าที่ถูกลบแล้ว ตอบ 409 พร้อมเหตุผลที่ต่างจากมีสินค้าใช้อยู่", async () => {
    const url = await createAttributeWithProducts([new Date()])

    const res = await agent.delete(url).expect(409)

    expect(res.body.message).toBe("ลบไม่ได้ เพราะยังมีสินค้าที่ลบไปแล้วผูกกับคุณลักษณะนี้")
    await expectKept()
  })

  it("id ผิดตอบ 400 ไม่พบรายการตอบ 404", async () => {
    await agent.delete("/api/v1/variant-attributes/abc").expect(400)
    await agent.delete(`/api/v1/variant-attributes/${randomUUID()}`).expect(404)
  })
})
