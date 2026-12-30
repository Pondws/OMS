import { expect, it } from "vitest"

import {
  ACTIVITY_TEXT,
  CHANNEL_TEXT,
  FULFILLMENT_TEXT,
  ORDER_STATUS_TEXT,
  PAYMENT_STATUS_TEXT,
  VIEW_TEXT,
} from "./order.const"
import {
  ORDER_ACTIVITY_TYPES,
  ORDER_CHANNELS,
  ORDER_FULFILLMENTS,
  ORDER_PAYMENT_STATUSES,
  ORDER_STATUSES,
  ORDER_VIEWS,
} from "./order.response"

it.each([
  ["สถานะงาน", ORDER_STATUSES, ORDER_STATUS_TEXT],
  ["สถานะเงิน", ORDER_PAYMENT_STATUSES, PAYMENT_STATUS_TEXT],
  ["วิธีรับ", ORDER_FULFILLMENTS, FULFILLMENT_TEXT],
  ["ช่องทาง", ORDER_CHANNELS, CHANNEL_TEXT],
  ["ประวัติ", ORDER_ACTIVITY_TYPES, ACTIVITY_TEXT],
  ["มุมมอง", ORDER_VIEWS, VIEW_TEXT],
])("%s มีข้อความครบและไม่ซ้ำกัน", (_label, values, text) => {
  expect(Object.keys(text)).toEqual([...values])
  expect(new Set(Object.values(text)).size).toBe(values.length)
})
