import { expect, it, vi } from "vitest"

import { closeOnEscapeFirst } from "./escape-guard"

const press = (target: EventTarget, key: string) =>
  target.dispatchEvent(Object.assign(new Event("keydown", { cancelable: true }), { key }))

it("Esc ปิดชั้นบนสุดอย่างเดียว ชั้นล่างได้รับเมื่อชั้นบนปิดแล้ว", () => {
  const target = new EventTarget()
  const [closeTop, below] = [vi.fn(), vi.fn()]
  const stop = closeOnEscapeFirst(target, closeTop)
  target.addEventListener("keydown", below)

  press(target, "ArrowRight")
  expect([closeTop.mock.calls.length, below.mock.calls.length]).toEqual([0, 1])

  press(target, "Escape")
  expect([closeTop.mock.calls.length, below.mock.calls.length]).toEqual([1, 1])

  stop()
  press(target, "Escape")
  expect([closeTop.mock.calls.length, below.mock.calls.length]).toEqual([1, 2])
})
