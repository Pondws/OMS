import { beforeAll, beforeEach, describe, expect, it } from "vitest"

import { login, prisma, resetShop } from "./helpers/db"

const PATH = "/api/v1/product-tags"
const COLORS = [
  "#F9DDE4",
  "#FBEFC2",
  "#FBE0CF",
  "#DDEDD5",
  "#DCE7F5",
  "#E7DFF3",
  "#D5EEE7",
  "#ECEBE7",
]
const DEFAULT_COLOR = "#ECEBE7"

let agent: Awaited<ReturnType<typeof login>>["agent"]

beforeAll(async () => {
  ;({ agent } = await login())
})
beforeEach(resetShop)

const create = async (body: Record<string, unknown> = {}) => {
  const res = await agent
    .post(PATH)
    .send({ name: "ก", ...body })
    .expect(201)
  return res.body.data
}

const stored = () => prisma.productTag.findFirstOrThrow()

describe("สีแท็ก", () => {
  it.each(COLORS)("รับสี %s และส่งกลับทุกที่ที่อ่านแท็ก", async (color) => {
    const { id } = await create({ color })

    const list = await agent.get(PATH).expect(200)
    const detail = await agent.get(`${PATH}/${id}`).expect(200)

    expect(list.body.data[0]).toMatchObject({ color, description: null })
    expect(detail.body.data).toMatchObject({ color, description: null })
  })

  it("ไม่ส่งสีตอนสร้างได้สีเทา", async () => {
    expect((await create()).color).toBe(DEFAULT_COLOR)
  })

  it.each(["#000000", "#f9dde4", "F9DDE4", "", null])("สี %j ตอบ 400", async (color) => {
    await agent.post(PATH).send({ name: "ก", color }).expect(400)

    const { id, updatedAt } = await create()
    await agent.put(`${PATH}/${id}`).send({ name: "ก", color, updatedAt }).expect(400)
    expect((await stored()).color).toBe(DEFAULT_COLOR)
  })
})

describe("คำอธิบายแท็ก", () => {
  it("ยาว 120 ตัวได้ 121 ตัวตอบ 400", async () => {
    const description = "ก".repeat(120)
    const { id } = await create({ description })
    expect((await stored()).description).toBe(description)

    await agent
      .post(PATH)
      .send({ name: "ข", description: `${description}ก` })
      .expect(400)
    await agent
      .put(`${PATH}/${id}`)
      .send({ name: "ก", description: `${description}ก` })
      .expect(400)
  })

  it.each(["", "   ", null])("ล้างด้วย %j เก็บเป็น null", async (description) => {
    const { id, updatedAt } = await create({ description: "ของเดิม" })

    const res = await agent
      .put(`${PATH}/${id}`)
      .send({ name: "ก", description, updatedAt })
      .expect(200)

    expect(res.body.data.description).toBeNull()
    expect((await stored()).description).toBeNull()
  })
})

describe("ค่าที่ไม่ได้ส่ง", () => {
  const kept = { color: "#D5EEE7", description: "ขายช่วงปลายปี" }

  it("แก้ชื่อแล้วสีและคำอธิบายไม่หาย", async () => {
    const { id, updatedAt } = await create(kept)

    const res = await agent.put(`${PATH}/${id}`).send({ name: "ข", updatedAt }).expect(200)

    expect(res.body.data).toMatchObject({ name: "ข", ...kept })
  })

  it("เปลี่ยนสถานะแล้วสีและคำอธิบายไม่หาย", async () => {
    const { id } = await create(kept)

    const res = await agent.patch(`${PATH}/${id}/status`).send({ status: "INACTIVE" }).expect(200)

    expect(res.body.data).toMatchObject(kept)
    expect(await stored()).toMatchObject(kept)
  })
})
