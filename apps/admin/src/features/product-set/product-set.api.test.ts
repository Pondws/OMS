import { afterEach, describe, expect, it, vi } from "vitest"

import { apiClient } from "@/lib/api-client"
import { handleError } from "@/lib/handle-error"

import { productSetApi } from "./product-set.api"
import { fixedItem, PRODUCT_SET, setValues } from "./product-set.fixtures"
import { toPayload } from "./product-set.mapper"

const payload = toPayload(setValues([fixedItem()]))
const meta = { total: 1, totalPages: 1 }
const blocked = {
  ...PRODUCT_SET,
  isSellable: false,
  minSaving: null,
  maxPrice: null,
  available: 0,
  blockers: [
    {
      groupId: "g1",
      groupName: null,
      options: [{ skuId: "cake", productName: "เค้กวานิลลา", variantLabel: null, reason: "DELETED" }],
    },
  ],
}

const respond = (method: "get" | "post" | "put" | "patch", body: unknown) =>
  vi.spyOn(apiClient, method).mockResolvedValue({ data: body })

afterEach(() => vi.restoreAllMocks())

const cases = [
  {
    name: "getAll",
    method: "get" as const,
    call: () => productSetApi.getAll({}),
    valid: { data: [PRODUCT_SET, blocked], meta },
    expected: { data: [PRODUCT_SET, blocked], meta },
    invalid: { data: [{ ...PRODUCT_SET, available: undefined }], meta },
  },
  {
    name: "getById",
    method: "get" as const,
    call: () => productSetApi.getById("set-1"),
    valid: { data: PRODUCT_SET },
    expected: PRODUCT_SET,
    invalid: { data: { ...PRODUCT_SET, updatedAt: undefined } },
  },
  {
    name: "create",
    method: "post" as const,
    call: () => productSetApi.create(payload),
    valid: { data: PRODUCT_SET },
    expected: PRODUCT_SET,
    invalid: { data: { ...PRODUCT_SET, groups: undefined } },
  },
  {
    name: "update",
    method: "put" as const,
    call: () => productSetApi.update("set-1", payload),
    valid: { data: PRODUCT_SET },
    expected: PRODUCT_SET,
    invalid: { data: { ...PRODUCT_SET, price: 590 } },
  },
  {
    name: "updateStatus",
    method: "patch" as const,
    call: () => productSetApi.updateStatus("set-1", "INACTIVE"),
    valid: { data: PRODUCT_SET },
    expected: PRODUCT_SET,
    invalid: { data: { ...PRODUCT_SET, status: "DELETED" } },
  },
]

describe.each(cases)("productSetApi.$name", ({ method, call, valid, expected, invalid }) => {
  it("คืนข้อมูลเมื่อรูปแบบถูก", async () => {
    respond(method, valid)
    await expect(call()).resolves.toStrictEqual(expected)
  })

  it.each([
    ["field ผิดหรือขาด", invalid],
    ["ไม่ใช่ JSON ของ API", "<html></html>"],
  ])("รูปแบบผิด (%s) เป็น error ที่แสดงข้อความภาษาไทย", async (_label, body) => {
    respond(method, body)
    const error = await call().then(
      () => undefined,
      (reason: unknown) => reason,
    )
    expect(error).toBeDefined()
    expect(handleError(error)).toBe("เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง")
  })
})
