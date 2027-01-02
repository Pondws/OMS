import { AxiosError, type AxiosResponse } from "axios"
import { describe, expect, it } from "vitest"

import {
  getFieldError,
  getFieldErrors,
  handleError,
  isConflictError,
  isReloadableConflict,
} from "./handle-error"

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

  it("ล็อกอินด้วยบัญชีที่ปิดแล้ว: บอกเหตุผลและทางออก", () => {
    const error = Object.assign(new Error("Forbidden"), {
      status: 403,
      error: { code: "ACCOUNT_DISABLED", message: "บัญชีนี้ถูกปิดใช้งาน กรุณาติดต่อแอดมิน" },
    })
    expect(handleError(error)).toBe("บัญชีนี้ถูกปิดใช้งาน กรุณาติดต่อแอดมิน")
  })
})

describe("getFieldError", () => {
  const errorWith = (data: unknown) =>
    new AxiosError("failed", undefined, undefined, undefined, {
      status: 409,
      data,
    } as AxiosResponse)

  it("คืนข้อความเฉพาะช่องที่ถาม", () => {
    const error = errorWith({ errors: [{ field: "code", message: "รหัสซ้ำ" }] })
    expect(getFieldError(error, "code")).toBe("รหัสซ้ำ")
    expect(getFieldError(error, "name")).toBeUndefined()
  })

  it("คืนทุกช่องรวมช่องของรายการย่อย", () => {
    const errors = [
      { field: "groups.0.name", message: "ชื่อซ้ำ" },
      { field: "price", message: "ราคาผิด" },
    ]
    expect(getFieldErrors(errorWith({ errors }))).toEqual(errors)
    expect(getFieldErrors(errorWith({ message: "ซ้ำ" }))).toEqual([])
    expect(getFieldErrors(null)).toEqual([])
  })

  it("ไม่มีข้อมูลของช่องคืน undefined", () => {
    expect(getFieldError(errorWith({ message: "ซ้ำ" }), "code")).toBeUndefined()
    expect(getFieldError(new AxiosError("Network Error"), "code")).toBeUndefined()
    expect(getFieldError(null, "code")).toBeUndefined()
  })
})

describe("isReloadableConflict", () => {
  const errorWith = (status: number, data?: unknown) =>
    new AxiosError("failed", undefined, undefined, undefined, { status, data } as AxiosResponse)

  it("จริงเฉพาะ 409 ที่ API ส่งรหัส STALE", () => {
    expect(isReloadableConflict(errorWith(409, { message: "เก่า", code: "STALE" }))).toBe(true)
    expect(isReloadableConflict(errorWith(409, { message: "ซ้ำ" }))).toBe(false)
    expect(isReloadableConflict(errorWith(409))).toBe(false)
    expect(isReloadableConflict(errorWith(400, { code: "STALE" }))).toBe(false)
    expect(isReloadableConflict(new AxiosError("Network Error"))).toBe(false)
    expect(isReloadableConflict(null)).toBe(false)
  })
})

describe("isConflictError", () => {
  const errorWith = (status: number) =>
    new AxiosError("failed", undefined, undefined, undefined, { status } as AxiosResponse)

  it("จริงเฉพาะเมื่อ API ตอบ 409", () => {
    expect(isConflictError(errorWith(409))).toBe(true)
    expect(isConflictError(errorWith(400))).toBe(false)
    expect(isConflictError(new AxiosError("Network Error", AxiosError.ERR_NETWORK))).toBe(false)
    expect(isConflictError(null)).toBe(false)
  })
})
