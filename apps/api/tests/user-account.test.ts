import { beforeEach, describe, expect, it } from "vitest"

import { resetUserPassword, setUserRole } from "../scripts/user-account"
import { auth } from "../src/lib/auth"
import { login, prisma } from "./helpers/db"

beforeEach(async () => {
  await prisma.user.deleteMany()
})

const createUser = async () => {
  const { agent, userId } = await login()
  const { email } = await prisma.user.findUniqueOrThrow({ where: { id: userId } })
  return { agent, userId, email }
}

const roleOf = async (id: string) => (await prisma.user.findUniqueOrThrow({ where: { id } })).role

describe("role และสถานะบัญชี", () => {
  it("บัญชีที่ไม่ระบุ role เป็นพนักงานที่เปิดใช้งาน", async () => {
    const { userId } = await createUser()

    expect(await prisma.user.findUnique({ where: { id: userId } })).toMatchObject({
      role: "STAFF",
      status: "ACTIVE",
    })
  })
})

describe("setUserRole", () => {
  it("ตั้งแอดมินคนแรกได้", async () => {
    const { userId, email } = await createUser()

    await setUserRole(email, "ADMIN")

    expect(await roleOf(userId)).toBe("ADMIN")
  })

  it("ลด role ของแอดมินคนสุดท้ายไม่ได้ แม้มีแอดมินที่ปิดบัญชีแล้ว", async () => {
    const active = await createUser()
    const inactive = await createUser()
    await setUserRole(active.email, "ADMIN")
    await prisma.user.update({
      where: { id: inactive.userId },
      data: { role: "ADMIN", status: "INACTIVE" },
    })

    await expect(setUserRole(active.email, "STAFF")).rejects.toThrow("คนสุดท้าย")
    expect(await roleOf(active.userId)).toBe("ADMIN")
  })

  it("ลด role แอดมินสองคนพร้อมกัน สำเร็จได้คนเดียว", async () => {
    const first = await createUser()
    const second = await createUser()
    await setUserRole(first.email, "ADMIN")
    await setUserRole(second.email, "ADMIN")

    const results = await Promise.allSettled([
      setUserRole(first.email, "STAFF"),
      setUserRole(second.email, "STAFF"),
    ])

    expect(results.map(({ status }) => status).sort()).toEqual(["fulfilled", "rejected"])
    expect(await prisma.user.count({ where: { role: "ADMIN" } })).toBe(1)
  })

  it("แจ้งเมื่อไม่พบอีเมล", async () => {
    await expect(setUserRole("nobody@example.com", "ADMIN")).rejects.toThrow("ไม่พบผู้ใช้")
  })
})

describe("resetUserPassword", () => {
  it("ใช้รหัสใหม่ล็อกอินได้ และ session เดิมของบัญชีนั้นใช้ไม่ได้", async () => {
    const target = await createUser()
    const other = await createUser()
    const password = "new-password-123"
    const { password: passwordContext } = await auth.$context

    await resetUserPassword(target.email, await passwordContext.hash(password))

    await target.agent.get("/api/v1/product-tags").expect(401)
    await other.agent.get("/api/v1/product-tags").expect(200)
    await target.agent
      .post("/api/auth/sign-in/email")
      .send({ email: target.email, password })
      .expect(200)
  })

  it("แจ้งเมื่อไม่พบอีเมล", async () => {
    await expect(resetUserPassword("nobody@example.com", "hash")).rejects.toThrow("ไม่พบผู้ใช้")
  })
})
