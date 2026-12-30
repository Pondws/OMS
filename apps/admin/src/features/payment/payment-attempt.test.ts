import { describe, expect, it } from "vitest"

import {
  getUnknownBody,
  isUnresolved,
  NO_ATTEMPT,
  reduceAttempt,
  type AttemptEvent,
  type AttemptState,
} from "./payment-attempt"

type Body = { requestId: string; amount: string }

const body = (requestId: string, amount = "715"): Body => ({ requestId, amount })
const open = (newRequestId: string) => ({ type: "open", newRequestId }) as const
const send = (value: Body) => ({ type: "send", body: value }) as const
const resend = { type: "resend" } as const
const saved = { type: "saved" } as const
const timeout = { type: "failed", error: "หมดเวลา", isUnknown: true } as const
const refused = { type: "failed", error: "ไม่มีสิทธิ์", isUnknown: false } as const

const run = (...events: AttemptEvent<Body>[]) =>
  events.reduce<AttemptState<Body>>(reduceAttempt, NO_ATTEMPT)

const unknown = () => run(open("a"), send(body("a")), timeout)

describe("ไม่รู้ผล", () => {
  it("ปิดแล้วเปิดใหม่ได้คำขอเดิมทั้ง requestId และเนื้อหา", () => {
    const reopened = reduceAttempt(unknown(), open("b"))
    expect(reopened).toMatchObject({ status: "unknown", requestId: "a", body: body("a") })
    expect(isUnresolved(reopened)).toBe(true)
  })

  it("ส่งได้เฉพาะเนื้อหาเดิม แม้มีคนสั่งส่งยอดใหม่", () => {
    expect(reduceAttempt(unknown(), send(body("a", "1")))).toEqual(unknown())
    expect(reduceAttempt(unknown(), resend)).toMatchObject({ status: "sending", body: body("a") })
  })

  it("ไม่รู้ผลซ้ำอีกครั้ง ยังเป็นคำขอเดิม", () => {
    expect(run(open("a"), send(body("a")), timeout, resend, timeout)).toEqual(unknown())
  })

  it("ส่งซ้ำแล้วถูกปฏิเสธ ไม่ได้แปลว่าครั้งแรกไม่ถูกบันทึก", () => {
    const state = run(open("a"), send(body("a")), timeout, resend, refused, open("b"))
    expect(state).toMatchObject({
      status: "unknown",
      requestId: "a",
      body: body("a"),
      error: "ไม่มีสิทธิ์",
    })
    expect(reduceAttempt(state, resend)).toMatchObject({ status: "sending", error: null })
  })

  it("ส่งซ้ำสำเร็จแล้ว เปิดครั้งต่อไปเป็นเงินก้อนใหม่", () => {
    const state = run(open("a"), send(body("a")), timeout, resend, saved)
    expect(isUnresolved(state)).toBe(false)
    expect(getUnknownBody(state)).toBeNull()
    expect(reduceAttempt(state, open("b"))).toMatchObject({ status: "idle", requestId: "b" })
  })
})

it("ป้ายยังไม่รู้ผลแสดงต่อระหว่างส่งซ้ำ แต่ไม่แสดงตอนส่งครั้งแรก", () => {
  expect(getUnknownBody(run(open("a"), send(body("a"))))).toBeNull()
  expect(getUnknownBody(unknown())).toEqual(body("a"))
  expect(getUnknownBody(reduceAttempt(unknown(), resend))).toEqual(body("a"))
})

describe("รู้ผลแน่นอน", () => {
  it("ถูกปฏิเสธตั้งแต่ครั้งแรก แก้แล้วส่งใหม่ได้ และเปิดใหม่ได้ requestId ใหม่", () => {
    const state = run(open("a"), send(body("a")), refused)
    expect(state).toMatchObject({ status: "idle", requestId: "a", error: "ไม่มีสิทธิ์" })
    expect(isUnresolved(state)).toBe(false)
    expect(reduceAttempt(state, send(body("a", "1")))).toMatchObject({
      status: "sending",
      body: body("a", "1"),
      error: null,
    })
    expect(reduceAttempt(state, open("b"))).toMatchObject({ requestId: "b", error: null })
  })

  it("แก้หลังถูกปฏิเสธแล้วไม่รู้ผล ต้องส่งเนื้อหาครั้งล่าสุด", () => {
    const state = run(open("a"), send(body("a")), refused, send(body("a", "1")), timeout, resend)
    expect(state.body).toEqual(body("a", "1"))
  })
})

it("กดส่งรัวหรือเปิดกล่องใหม่ระหว่างส่ง ไม่เกิดคำขอใหม่", () => {
  const sending = run(open("a"), send(body("a")))
  for (const event of [send(body("a", "1")), resend, open("b")]) {
    expect(reduceAttempt(sending, event)).toBe(sending)
  }
  expect(isUnresolved(sending)).toBe(true)
})
