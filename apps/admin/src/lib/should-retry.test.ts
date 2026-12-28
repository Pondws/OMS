import { AxiosError, type AxiosResponse } from "axios"
import { describe, expect, it } from "vitest"

import { shouldRetry } from "./should-retry"

const httpError = (status: number) =>
  new AxiosError("failed", undefined, undefined, undefined, { status } as AxiosResponse)

describe("shouldRetry", () => {
  it.each([400, 401, 404, 429])("ไม่ลองซ้ำเมื่อได้ %i", (status) => {
    expect(shouldRetry(0, httpError(status))).toBe(false)
  })

  it("ไม่ลองซ้ำเมื่อหมดเวลา", () => {
    expect(shouldRetry(0, new AxiosError("timeout", AxiosError.ETIMEDOUT))).toBe(false)
  })

  it.each([
    ["5xx", httpError(500)],
    ["ต่อเซิร์ฟเวอร์ไม่ได้", new AxiosError("Network Error", AxiosError.ERR_NETWORK)],
    ["error อื่น", new Error("unknown")],
  ])("%s ลองซ้ำไม่เกิน 2 ครั้ง", (_, error) => {
    expect(shouldRetry(0, error)).toBe(true)
    expect(shouldRetry(1, error)).toBe(true)
    expect(shouldRetry(2, error)).toBe(false)
  })
})
