import type { Status } from "@/types/status-type"

export const ALERT_TEXT = {
  action: { create: "สร้าง", update: "แก้ไข", delete: "ลบ" },
}

export const STATUS_TEXT: Record<Status, string> = { ACTIVE: "เปิดใช้งาน", INACTIVE: "ปิดใช้งาน" }

export const STATUS = [
  { label: "เปิดใช้งาน", value: "ACTIVE" },
  { label: "ปิดใช้งาน", value: "INACTIVE" },
]

export const DATETYPE_OPTION = [
  { label: "วันที่สร้าง", value: "createdAt" },
  { label: "วันที่อัปเดต", value: "updatedAt" },
]
