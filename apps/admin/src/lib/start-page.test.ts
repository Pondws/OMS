import { describe, expect, it } from "vitest"

import { permissionsSchema, type Permissions } from "./permissions"
import { getStartPage } from "./start-page"

// อ่านตารางจริงของ API และไม่ import ตรง ๆ เพราะ typecheck ของแอปนี้ไม่มี Prisma client
const apiPermissions = new URL("../../../api/src/permissions.ts", import.meta.url).href
const { ROLE_PERMISSIONS } = (await import(/* @vite-ignore */ apiPermissions)) as {
  ROLE_PERMISSIONS: Record<string, unknown>
}

describe("getStartPage", () => {
  it("ปลายทางของทุก role", () => {
    const startPages = Object.entries(ROLE_PERMISSIONS).map(([role, permissions]) => [
      role,
      getStartPage(permissionsSchema.parse(permissions)),
    ])

    expect(Object.fromEntries(startPages)).toEqual({
      ADMIN: "/dashboard",
      MANAGER: "/dashboard",
      STAFF: "/dashboard",
      KITCHEN: "/production",
    })
  })

  it("ดูออเดอร์และงานผลิตไม่ได้ไปหน้าสต็อก", () => {
    const permissions: Permissions = {
      product: "none",
      inventory: "view",
      staff: "none",
      customer: "none",
      order: "none",
      payment: "none",
      production: "none",
      report: "none",
    }

    expect(getStartPage(permissions)).toBe("/inventory")
  })
})
