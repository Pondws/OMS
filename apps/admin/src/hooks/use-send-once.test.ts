import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"

import { useSendOnce } from "./use-send-once"

type Options = {
  onSuccess?: (...args: unknown[]) => void
  onError?: (...args: unknown[]) => void
}

/** ได้ฟังก์ชันจาก render เดียว เหมือนคลิกที่สองที่มาก่อน render ถัดไป */
const setup = () => {
  const mutate = vi.fn<(body: string, options?: Options) => void>()
  let send!: (body: string, options?: Options) => void
  renderToStaticMarkup(
    createElement(function Form() {
      send = useSendOnce(mutate as never) as never
      return null
    }),
  )
  return { mutate, send }
}

describe("useSendOnce", () => {
  it("กดซ้ำก่อน render ถัดไป ส่งครั้งเดียว", () => {
    const { mutate, send } = setup()
    send("a")
    send("a")
    expect(mutate).toHaveBeenCalledTimes(1)
  })

  it("บันทึกสำเร็จแล้วไม่ส่งอีก ระหว่างที่ฟอร์มกำลังปิด", () => {
    const { mutate, send } = setup()
    send("a")
    mutate.mock.calls[0][1]?.onSuccess?.("saved")
    send("a")
    expect(mutate).toHaveBeenCalledTimes(1)
  })

  it("ส่งไม่สำเร็จแล้วส่งใหม่ได้", () => {
    const { mutate, send } = setup()
    send("a")
    mutate.mock.calls[0][1]?.onError?.(new Error())
    send("b")
    expect(mutate.mock.calls.map(([body]) => body)).toEqual(["a", "b"])
  })

  it("ส่งต่อ callback ของผู้เรียก", () => {
    const { mutate, send } = setup()
    const options = { onSuccess: vi.fn(), onError: vi.fn() }
    const error = new Error()
    send("a", options)
    const sent = mutate.mock.calls[0][1]
    sent?.onSuccess?.("saved")
    expect(options.onSuccess).toHaveBeenCalledWith("saved")
    sent?.onError?.(error, "a")
    expect(options.onError).toHaveBeenCalledWith(error, "a")
  })
})
