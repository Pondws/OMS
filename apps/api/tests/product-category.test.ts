import { beforeAll, beforeEach, describe, expect, it } from "vitest"

import {
  categoryImagePath,
  createCategory,
  imagePath,
  login,
  prisma,
  resetShop,
} from "./helpers/db"

const PATH = "/api/v1/product-categories"
const DUPLICATE_SLUG = {
  message: "slug นี้ถูกใช้แล้ว",
  errors: [{ field: "slug", message: "slug นี้ถูกใช้แล้ว" }],
}

let agent: Awaited<ReturnType<typeof login>>["agent"]

beforeAll(async () => {
  ;({ agent } = await login())
})
beforeEach(resetShop)

const create = async (body: Record<string, unknown> = {}) => {
  const res = await agent
    .post(PATH)
    .send({ name: "เค้กผลไม้", slug: "fruit-cakes", ...body })
    .expect(201)
  return res.body.data
}

const stored = (id: string) => prisma.productCategory.findUniqueOrThrow({ where: { id } })

describe("slug หมวดหมู่", () => {
  it("ซ้ำตอบ 409 ที่ช่อง slug ทั้งตอนสร้างและแก้ไข", async () => {
    await create()
    const other = await create({ name: "คุกกี้", slug: "cookies" })

    const created = await agent.post(PATH).send({ name: "ใหม่", slug: "fruit-cakes" }).expect(409)
    expect(created.body).toEqual(DUPLICATE_SLUG)

    const updated = await agent
      .put(`${PATH}/${other.id}`)
      .send({ name: "คุกกี้", slug: "fruit-cakes", updatedAt: other.updatedAt })
      .expect(409)
    expect(updated.body).toEqual(DUPLICATE_SLUG)
    expect((await stored(other.id)).slug).toBe("cookies")
  })

  it.each([
    ["ไม่ส่ง", undefined],
    ["null", null],
    ["ว่าง", ""],
    ["ภาษาไทย", "เค้ก"],
    ["ตัวพิมพ์ใหญ่", "Cake"],
    ["ขีดซ้อน", "fruit--cake"],
    ["ขีดท้าย", "cake-"],
    ["ยาวเกิน 120 ตัว", "a".repeat(121)],
  ])("%s ตอบ 400 ที่ช่อง slug ทั้งตอนสร้างและแก้ไข", async (_label, slug) => {
    const { id, updatedAt } = await create()
    const slugError = expect.objectContaining({ field: "slug" })

    const created = await agent.post(PATH).send({ name: "ใหม่", slug }).expect(400)
    expect(created.body.errors).toContainEqual(slugError)
    const body = { name: "ใหม่", slug, updatedAt }
    const updated = await agent.put(`${PATH}/${id}`).send(body).expect(400)
    expect(updated.body.errors).toContainEqual(slugError)
  })

  it("ยาว 120 ตัวได้", async () => {
    const slug = "a".repeat(120)
    expect((await create({ slug })).slug).toBe(slug)
  })

  it("หมวดเดิมที่ยังไม่มี slug อ่านและเปลี่ยนสถานะได้ และเติม slug ตอนแก้ไขได้", async () => {
    const { id } = await createCategory()
    const url = `${PATH}/${id}`

    const list = await agent.get(PATH).expect(200)
    expect(list.body.data[0]).toMatchObject({ slug: null, image: null })
    const detail = await agent.get(url).expect(200)
    expect(detail.body.data).toMatchObject({ slug: null, image: null })
    const closed = await agent.patch(`${url}/status`).send({ status: "INACTIVE" }).expect(200)

    const { updatedAt } = closed.body.data
    const updated = await agent.put(url).send({ name: "เค้ก", slug: "cakes", updatedAt }).expect(200)
    expect(updated.body.data.slug).toBe("cakes")
  })
})

describe("รูปหมวดหมู่", () => {
  it("ส่งกลับ path และ url ทุกที่ที่อ่านหมวดหมู่", async () => {
    const path = categoryImagePath()
    const image = { path, url: expect.stringMatching(new RegExp(`/images/${path}$`)) }

    const created = await create({ imagePath: path })
    expect(created.image).toEqual(image)

    const list = await agent.get(PATH).expect(200)
    expect(list.body.data[0].image).toEqual(image)
    const detail = await agent.get(`${PATH}/${created.id}`).expect(200)
    expect(detail.body.data.image).toEqual(image)
  })

  it.each([
    ["จากโฟลเดอร์ products", imagePath()],
    ["ไฟล์ -sm", categoryImagePath().replace(".webp", "-sm.webp")],
    ["ที่ไม่ใช่ชื่อจากการอัปโหลด", "product-categories/cake.webp"],
    ["ที่ย้อนโฟลเดอร์", `product-categories/../${imagePath()}`],
    ["ว่าง", ""],
  ])("รูป%sตอบ 400 ทั้งตอนสร้างและแก้ไข", async (_label, path) => {
    const kept = categoryImagePath()
    const { id, updatedAt } = await create({ imagePath: kept })

    const created = await agent
      .post(PATH)
      .send({ name: "ใหม่", slug: "new", imagePath: path })
      .expect(400)
    expect(created.body.errors).toEqual([{ field: "imagePath", message: "รูปไม่ถูกต้อง" }])
    const updated = await agent
      .put(`${PATH}/${id}`)
      .send({ name: "ใหม่", slug: "new", imagePath: path, updatedAt })
      .expect(400)
    expect(updated.body.errors).toEqual([{ field: "imagePath", message: "รูปไม่ถูกต้อง" }])
    expect((await stored(id)).imagePath).toBe(kept)
  })

  it("ไม่ส่งรูปใช้รูปเดิม ส่งรูปใหม่เปลี่ยนรูป ส่ง null เอารูปออก", async () => {
    const [first, second] = [categoryImagePath(), categoryImagePath()]
    const { id } = await create({ imagePath: first })
    const put = async (extra: object) => {
      const res = await agent
        .put(`${PATH}/${id}`)
        .send({
          name: "เค้กผลไม้",
          slug: "fruit-cakes",
          updatedAt: (await stored(id)).updatedAt,
          ...extra,
        })
        .expect(200)
      return res.body.data.image
    }

    expect(await put({})).toMatchObject({ path: first })
    expect(await put({ imagePath: second })).toMatchObject({ path: second })
    expect(await put({ imagePath: null })).toBeNull()
    expect((await stored(id)).imagePath).toBeNull()
  })
})

it("เปลี่ยนสถานะแล้ว slug และรูปยังอยู่", async () => {
  const path = categoryImagePath()
  const { id } = await create({ imagePath: path })

  const res = await agent.patch(`${PATH}/${id}/status`).send({ status: "INACTIVE" }).expect(200)

  expect(res.body.data).toMatchObject({ slug: "fruit-cakes", image: { path } })
  expect(await stored(id)).toMatchObject({
    status: "INACTIVE",
    slug: "fruit-cakes",
    imagePath: path,
  })
})
