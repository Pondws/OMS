import { afterEach, describe, expect, it, vi } from "vitest"

import { apiClient } from "@/lib/api-client"
import { handleError } from "@/lib/handle-error"

import { variantAttributeApi } from "./variant-attribute.api"

const GENERIC_MESSAGE = "เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง"

const summary = {
  id: "a",
  name: "สี",
  code: "COLOR",
  type: "CIRCLE",
  status: "ACTIVE",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-02T00:00:00.123Z",
}
const option = { id: "1", name: "แดง", code: "RED", colorHex: "#FF0000", sortOrder: 1 }
const detail = { ...summary, inUse: true, options: [{ ...option, inUse: true }] }
const withoutCode = {
  ...detail,
  code: null,
  options: [{ ...option, code: null, inUse: true }],
}
const listItem = { ...summary, optionCount: 1, productCount: 0 }
const form = {
  name: "สี",
  code: "COLOR",
  status: "ACTIVE" as const,
  type: "CIRCLE" as const,
  options: [],
}

const choice = {
  id: "a",
  name: "สี",
  options: [
    { id: "1", name: "แดง", code: "RED", colorHex: null },
    { id: "2", name: "ดำ", code: null, colorHex: null },
  ],
}

const respond = (method: "get" | "post" | "put" | "patch", body: unknown) =>
  vi.spyOn(apiClient, method).mockResolvedValue({ data: body })

afterEach(() => vi.restoreAllMocks())

const cases = [
  {
    name: "getAll",
    method: "get" as const,
    call: () => variantAttributeApi.getAll(),
    valid: { data: [listItem], meta: { total: 1, totalPages: 1 } },
    expected: { data: [listItem], meta: { total: 1, totalPages: 1 } },
    invalid: { data: [summary], meta: { total: 1, totalPages: 1 } },
  },
  {
    name: "getById",
    method: "get" as const,
    call: () => variantAttributeApi.getById("a"),
    valid: { data: detail },
    expected: detail,
    invalid: { data: { ...summary, options: [option] } },
  },
  {
    name: "getById (ยังไม่มีรหัส)",
    method: "get" as const,
    call: () => variantAttributeApi.getById("a"),
    valid: { data: withoutCode },
    expected: withoutCode,
    invalid: { data: { ...detail, code: undefined } },
  },
  {
    name: "create (ไม่มี inUse)",
    method: "post" as const,
    call: () => variantAttributeApi.create(form),
    valid: { data: { ...summary, options: [option] } },
    expected: { ...summary, options: [option] },
    invalid: { data: summary },
  },
  {
    name: "update",
    method: "put" as const,
    call: () => variantAttributeApi.update("a", form),
    valid: { data: detail },
    expected: detail,
    invalid: { data: { ...detail, updatedAt: undefined } },
  },
  {
    name: "updateStatus",
    method: "patch" as const,
    call: () => variantAttributeApi.updateStatus("a", "INACTIVE"),
    valid: { data: summary },
    expected: summary,
    invalid: { data: { ...summary, status: "DELETED" } },
  },
  {
    name: "getOptions",
    method: "get" as const,
    call: () => variantAttributeApi.getOptions({}),
    valid: { data: [{ value: "a", label: "สี", data: choice }] },
    expected: [{ value: "a", label: "สี", data: choice }],
    invalid: { data: [{ value: "a", label: "สี" }] },
  },
]

describe.each(cases)("variantAttributeApi.$name", ({ method, call, valid, expected, invalid }) => {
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
    expect(handleError(error)).toBe(GENERIC_MESSAGE)
  })
})
