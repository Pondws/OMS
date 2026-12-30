import { describe, expect, it } from "vitest"

import { latestOnly } from "./latest-only"

const pending = <T>() => {
  let resolve!: (value: T) => void
  let reject!: (error: Error) => void
  const promise = new Promise<T>((done, fail) => {
    resolve = done
    reject = fail
  })
  return { promise, resolve, reject }
}

describe("latestOnly", () => {
  it("ได้ผลเฉพาะครั้งล่าสุด ไม่ว่าครั้งไหนเสร็จก่อน", async () => {
    const run = latestOnly()
    const [a, b] = [pending<string>(), pending<string>()]
    const first = run(() => a.promise)
    const second = run(() => b.promise)

    b.resolve("b")
    await expect(second).resolves.toEqual({ value: "b" })
    a.resolve("a")
    await expect(first).resolves.toBeUndefined()
  })

  it("กดรายการเดิมอีกครั้งหลังกดรายการอื่น ได้รายการที่กดล่าสุด", async () => {
    const run = latestOnly()
    const [a, b] = [pending<string>(), pending<string>()]
    const results = [run(() => a.promise), run(() => b.promise), run(() => a.promise)]
    b.resolve("b")
    a.resolve("a")
    await expect(Promise.all(results)).resolves.toEqual([undefined, undefined, { value: "a" }])
  })

  it("ครั้งก่อนหน้าที่ไม่สำเร็จไม่เป็น error แต่ครั้งล่าสุดเป็น", async () => {
    const run = latestOnly()
    const [a, b] = [pending(), pending()]
    const first = run(() => a.promise)
    const second = run(() => b.promise)
    a.reject(new Error("a"))
    b.reject(new Error("b"))
    await expect(first).resolves.toBeUndefined()
    await expect(second).rejects.toThrow("b")
  })
})
