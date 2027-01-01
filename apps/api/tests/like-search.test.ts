import { beforeAll, beforeEach, expect, it } from "vitest"

import { login, prisma, resetShop } from "./helpers/db"

let agent: Awaited<ReturnType<typeof login>>["agent"]

beforeAll(async () => {
  ;({ agent } = await login())
})
beforeEach(resetShop)

const PATHS = [
  ["/product-categories", "name"],
  ["/variant-attributes", "name"],
  ["/variant-attributes/options", "search"],
  ["/product-tags/options", "search"],
] as const

it.each(
  PATHS.flatMap(([path, param]) =>
    [
      ["%", "ลด 10%", "ลด 100"],
      ["a_b", "A_B", "AXB"],
      ["\\", "ก\\ข", "กข"],
    ].map((names) => [path, param, ...names] as const),
  ),
)("GET %s?%s=%s ได้เฉพาะชื่อที่มีอักขระนั้น", async (path, param, search, match, other) => {
  const data = [{ name: match }, { name: other }]
  await prisma.productCategory.createMany({ data })
  await prisma.variantAttribute.createMany({ data })
  await prisma.productTag.createMany({ data })

  const res = await agent
    .get(`/api/v1${path}`)
    .query({ [param]: search })
    .expect(200)
  const names = res.body.data.map(
    (item: { name?: string; label?: string }) => item.name ?? item.label,
  )
  expect(names).toEqual([match])
})
