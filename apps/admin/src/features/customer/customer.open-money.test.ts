import { AxiosError, type AxiosResponse } from "axios"
import { expect, it } from "vitest"

import { describeOpenMoney, getOpenMoneyFromError } from "./customer.open-money"

const order = {
  id: "o",
  number: 1001,
  outstanding: "0.00",
  amountToReturn: "0.00",
  pendingAmount: "0.00",
}
const apiError = (status: number, data: unknown) =>
  new AxiosError("x", undefined, undefined, undefined, { status, data } as AxiosResponse)

it.each([
  ["ค้างชำระ", { outstanding: "69.50" }, ["ค้างชำระ ฿69.50"]],
  ["ต้องคืน", { amountToReturn: "1200.00" }, ["ต้องคืน ฿1,200"]],
  ["สลิปรอตรวจ", { pendingAmount: "50.00" }, ["มีสลิปรอตรวจ ฿50"]],
  [
    "ค้างและมีสลิปรอตรวจ",
    { outstanding: "100.00", pendingAmount: "50.00" },
    ["ค้างชำระ ฿100", "มีสลิปรอตรวจ ฿50"],
  ],
])("บอกเฉพาะเงินที่ค้างอยู่จริง: %s", (_label, money, expected) => {
  expect(describeOpenMoney({ ...order, ...money })).toEqual(expected)
})

it("อ่านรายการล่าสุดจาก 409 ของการลบ", () => {
  const data = [{ ...order, outstanding: "100.00" }]
  expect(getOpenMoneyFromError(apiError(409, { message: "x", data }))).toEqual(data)
})

it.each([
  ["ออเดอร์ยังไม่จบ", apiError(409, { message: "x" })],
  ["รูปแบบผิด", apiError(409, { message: "x", data: [{ id: "o" }] })],
  ["ไม่ใช่ 409", apiError(400, { message: "x", data: [order] })],
  ["เน็ตหลุด", new AxiosError("x", AxiosError.ERR_NETWORK)],
])("ไม่มีรายการ: %s", (_label, error) => {
  expect(getOpenMoneyFromError(error)).toBeUndefined()
})
