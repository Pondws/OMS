import type { ScheduleType } from "./schedule.types"

export const stop: ScheduleType.Stop = {
  id: "a",
  number: 1042,
  status: "READY",
  dueAt: "2027-01-01T09:00:00.000Z",
  fulfillment: "DELIVERY",
  customerName: "สมใจ",
  customerPhone: "0811111111",
  recipientName: "ผู้รับ",
  recipientPhone: "0822222222",
  address: "1 ถนนสุขุมวิท",
  postalCode: "10110",
  outstanding: "600.00",
  pendingAmount: "0.00",
  items: [{ name: "เค้กวันเกิด", variantLabel: null, quantity: 1 }],
}
