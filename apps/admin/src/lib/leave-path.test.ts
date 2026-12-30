import { describe, expect, it } from "vitest"

import { getLeavePath } from "./leave-path"

const current = "https://oms.test/orders/new?customerId=a"
const click = { button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false }
const link = (href: string, target = "", isDownload = false) => ({ href, target, isDownload })

describe("getLeavePath", () => {
  it("ลิงก์ไปหน้าอื่นในระบบคืน path พร้อม query", () => {
    expect(getLeavePath(link("https://oms.test/orders?view=pending"), click, current)).toBe(
      "/orders?view=pending",
    )
    expect(getLeavePath(link("https://oms.test/orders/new"), click, current)).toBe("/orders/new")
  })

  it.each([
    ["ข้ามไปเนื้อหาหลักในหน้าเดิม", link(`${current}#main-content`), click],
    ["เปิดแท็บใหม่", link("https://oms.test/orders", "_blank"), click],
    ["กด Ctrl ค้างเพื่อเปิดแท็บใหม่", link("https://oms.test/orders"), { ...click, ctrlKey: true }],
    ["ปุ่มกลางของเมาส์", link("https://oms.test/orders"), { ...click, button: 1 }],
    ["ดาวน์โหลด", link("https://oms.test/a.csv", "", true), click],
    ["โทรออก", link("tel:0812345678"), click],
    // เบราว์เซอร์เตือนเองผ่าน beforeunload
    ["เว็บอื่น", link("https://example.com/"), click],
  ])("%s ไม่ต้องเตือน", (_label, target, event) => {
    expect(getLeavePath(target, event, current)).toBeNull()
  })
})
