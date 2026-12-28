import { AxiosError, type AxiosResponse } from "axios"
import { describe, expect, it } from "vitest"

import { handleError } from "./handle-error"

describe("handleError", () => {
  it("หมดเวลา: ใช้ข้อความที่ตั้งไว้กับ request", () => {
    expect(handleError(new AxiosError("อัปโหลดนานเกินไป", AxiosError.ETIMEDOUT))).toBe(
      "อัปโหลดนานเกินไป",
    )
  })

  it("API ตอบ error: ใช้ข้อความจาก API", () => {
    const response = { status: 409, data: { message: "ชื่อซ้ำ" } } as AxiosResponse
    expect(handleError(new AxiosError("failed", undefined, undefined, undefined, response))).toBe(
      "ชื่อซ้ำ",
    )
  })

  it("ต่อเซิร์ฟเวอร์ไม่ได้: ไม่แสดงข้อความภาษาอังกฤษของ axios", () => {
    expect(handleError(new AxiosError("Network Error", AxiosError.ERR_NETWORK))).toBe(
      "เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง",
    )
  })
})
