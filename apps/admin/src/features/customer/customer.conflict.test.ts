import { AxiosError, type AxiosResponse } from "axios"
import { expect, it } from "vitest"

import { getPhoneOwner, isStaleError } from "./customer.conflict"

const errorWith = (status: number, data: unknown) =>
  new AxiosError("failed", undefined, undefined, undefined, { status, data } as AxiosResponse)

const phoneTaken = { message: "ซ้ำ", errors: [{ field: "phone", message: "ซ้ำ" }] }
const owner = { id: "a", name: "สมใจ" }

it("เบอร์ซ้ำคืนลูกค้าเดิม และไม่ถือว่าข้อมูลเก่า", () => {
  const error = errorWith(409, { ...phoneTaken, data: owner })
  expect(getPhoneOwner(error)).toEqual(owner)
  expect(isStaleError(error)).toBe(false)
})

it("เบอร์ซ้ำที่ไม่บอกว่าของใครไม่มีคนให้เลือก", () => {
  const error = errorWith(409, phoneTaken)
  expect(getPhoneOwner(error)).toBeUndefined()
  expect(isStaleError(error)).toBe(false)
})

it("มีคนแก้ไปก่อนถือว่าข้อมูลเก่า", () => {
  const error = errorWith(409, { message: "มีคนแก้ไขรายการนี้ไปแล้ว" })
  expect(getPhoneOwner(error)).toBeUndefined()
  expect(isStaleError(error)).toBe(true)
  expect(isStaleError(errorWith(500, {}))).toBe(false)
})
