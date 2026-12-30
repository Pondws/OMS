import { expect, it } from "vitest"

import { MOVEMENT_REASON_FILTER, MOVEMENT_REASON_TEXT } from "./inventory.const"

it("RETURN มาจากการย้อนหรือยกเลิกออเดอร์ ไม่ใช่ลูกค้าเอาของมาคืน", () => {
  expect(MOVEMENT_REASON_TEXT.RETURN).toBe("คืนจากออเดอร์")
  expect(MOVEMENT_REASON_FILTER).toContainEqual({ label: "คืนจากออเดอร์", value: "RETURN" })
})
