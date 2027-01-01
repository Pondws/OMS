import { describe, expect, it } from "vitest"

import {
  canForget,
  getUnknownBody,
  isUnresolved,
  NO_ATTEMPT,
  reduceAttempt,
  restoreAttempt,
  syncPending,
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

describe("คำขอที่เก็บไว้", () => {
  it("กลับมาเป็นยังไม่รู้ผล ส่งได้เฉพาะเนื้อหาเดิม", () => {
    expect(restoreAttempt(body("a"))).toEqual(unknown())
    expect(restoreAttempt<Body>(null)).toBe(NO_ATTEMPT)
  })

  /** คำขอที่ยังเก็บอยู่หลังเหตุการณ์ทั้งหมด */
  const keptAfter = (...events: AttemptEvent<Body>[]) => {
    let kept: Body | null = null
    const store = {
      save: (value: Body) => void (kept = value),
      remove: (requestId: string) => {
        if (kept?.requestId === requestId) kept = null
      },
    }
    events.reduce<AttemptState<Body>>((state, event) => {
      const next = reduceAttempt(state, event)
      syncPending(store, state, next)
      return next
    }, NO_ATTEMPT)
    return kept
  }
  const sent = [open("a"), send(body("a"))]

  it.each([
    ["เปิดกล่องอย่างเดียว", [open("a")], null],
    ["กำลังส่ง", sent, body("a")],
    ["ไม่รู้ผล", [...sent, timeout], body("a")],
    ["ส่งซ้ำแล้วถูกปฏิเสธ", [...sent, timeout, resend, refused], body("a")],
    ["สำเร็จ", [...sent, saved], null],
    ["ส่งซ้ำสำเร็จ", [...sent, timeout, resend, saved], null],
    ["ถูกปฏิเสธตั้งแต่ครั้งแรก", [...sent, refused], null],
    ["เลิกติดตาม", [...sent, timeout, resend, refused, { type: "forget" } as const], null],
  ])("%s", (_name, events, kept) => {
    expect(keptAfter(...events)).toEqual(kept)
  })
})

it("เลิกติดตามได้เฉพาะหลังส่งซ้ำแล้วถูกปฏิเสธ แล้วเปิดเป็นเงินก้อนใหม่", () => {
  const forget = { type: "forget" } as const
  const sending = run(open("a"), send(body("a")))
  for (const state of [sending, unknown(), reduceAttempt(unknown(), resend)]) {
    expect(canForget(state)).toBe(false)
    expect(reduceAttempt(state, forget)).toBe(state)
  }
  const refusedAgain = run(open("a"), send(body("a")), timeout, resend, refused)
  expect(canForget(refusedAgain)).toBe(true)
  const state = reduceAttempt(refusedAgain, forget)
  expect(state).toEqual(NO_ATTEMPT)
  expect(reduceAttempt(state, open("b"))).toMatchObject({ status: "idle", requestId: "b" })
})
