import { describe, expect, it } from "vitest"

import {
  formatNet,
  getAxisTicks,
  getChangeText,
  getComparisonText,
  getLabelStep,
  getPointText,
  getPointTitle,
} from "./report.display"

describe("getChangeText", () => {
  it.each([
    ["เพิ่ม", { difference: "1200.00", percent: 12 }, "เพิ่มขึ้น ฿1,200 (12%)"],
    ["ลด", { difference: "-50.50", percent: -33.3 }, "ลดลง ฿50.50 (33.3%)"],
    ["เท่าเดิม", { difference: "0.00", percent: 0 }, "เท่ากับช่วงก่อน"],
    ["เป็น 0 ทั้งคู่", { difference: "0.00", percent: null }, "เท่ากับช่วงก่อน"],
    ["ช่วงก่อนเป็น 0 หรือติดลบ", { difference: "80.00", percent: null }, "เพิ่มขึ้น ฿80 จากช่วงก่อน"],
    ["ไม่มีให้เทียบ", null, "เทียบกับช่วงก่อนไม่ได้"],
  ])("%s", (_name, change, expected) => {
    expect(getChangeText(change, "baht")).toBe(expected)
  })

  it("จำนวนออเดอร์ไม่ใช่เงิน", () => {
    expect(getChangeText({ difference: -1500, percent: -50 }, "orders")).toBe(
      "ลดลง 1,500 ออเดอร์ (50%)",
    )
  })
})

it("บอกช่วงที่เทียบ และเวลาที่ตัดเมื่อช่วงที่เลือกยังไม่จบ", () => {
  const range = { startDate: "2026-12-08", endDate: "2026-12-09" }
  expect(getComparisonText({ ...range, until: null })).toBe("เทียบกับ 08/12/2026 - 09/12/2026")
  expect(getComparisonText({ ...range, until: "2026-12-09T05:30:00.000Z" })).toBe(
    "เทียบกับ 08/12/2026 - 09/12/2026 ถึง 12:30 น. ของวันสุดท้าย เพราะวันนี้ยังไม่จบ",
  )
  expect(getComparisonText({ startDate: "2026-12-08", endDate: "2026-12-08", until: null })).toBe(
    "เทียบกับ 08/12/2026",
  )
})

it("เทียบกับวันเดียวไม่พูดถึงวันสุดท้าย", () => {
  expect(
    getComparisonText({
      startDate: "2026-12-08",
      endDate: "2026-12-08",
      until: "2026-12-08T05:30:00.000Z",
    }),
  ).toBe("เทียบกับ 08/12/2026 ถึง 12:30 น. เพราะวันนี้ยังไม่จบ")
})

it("ช่วงที่เลือกเลยวันนี้ไป บอกวันที่ตัดจริง ไม่ใช่วันสุดท้าย", () => {
  expect(
    getComparisonText({
      startDate: "2026-12-01",
      endDate: "2026-12-31",
      until: "2026-12-02T05:30:00.000Z",
    }),
  ).toBe("เทียบกับ 01/12/2026 - 02/12/2026 ถึง 12:30 น. ของวันสุดท้าย เพราะวันนี้ยังไม่จบ")
})

it("ยอดติดลบใส่เครื่องหมายหน้า ฿ เหมือนยอดคืนในหน้ารายการเงิน", () => {
  expect(formatNet("-20.50")).toBe("−฿20.50")
  expect(formatNet("20.50")).toBe("฿20.50")
})

describe("กราฟ", () => {
  it.each([
    [0, [0, 1]],
    [1, [0, 1]],
    [950, [0, 200, 400, 600, 800, 1000]],
    [1001, [0, 200, 400, 600, 800, 1000, 1200]],
    [18_665, [0, 5_000, 10_000, 15_000, 20_000]],
  ])("แกนของยอด %i เป็นเลขกลม และไม่ต่ำกว่ายอด", (max, ticks) => {
    expect(getAxisTicks(max)).toEqual(ticks)
  })

  it("มีป้ายวันไม่เกิน 11 ป้าย", () => {
    expect([1, 7, 11, 12, 31].map(getLabelStep)).toEqual([1, 1, 1, 2, 3])
  })

  const day = { startDate: "2026-12-01", endDate: "2026-12-01", sales: "1200.00", orders: 3 }
  const month = { ...day, endDate: "2026-12-31" }

  it("ชื่อแท่งเป็นวันหรือเดือน เดือนที่ไม่เต็มบอกวัน", () => {
    expect(getPointTitle(day, "day")).toBe("01/12/2026")
    expect(getPointTitle(month, "month")).toBe("12/2026")
    expect(getPointTitle({ ...month, startDate: "2026-12-10" }, "month")).toBe(
      "12/2026 (วันที่ 10-31)",
    )
    expect(getPointTitle({ ...month, startDate: "2026-12-31" }, "month")).toBe("12/2026 (วันที่ 31)")
  })

  it("อ่านค่าของแท่งได้โดยไม่ต้องเห็นกราฟ", () => {
    expect(getPointText(day, "day")).toBe("01/12/2026 ยอดขาย ฿1,200 จาก 3 ออเดอร์")
  })
})
