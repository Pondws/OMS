import { z } from "zod"

import { multilineTextSchema } from "@/lib/text-schema"

import { MAX_NOTE_LENGTH } from "./order.const"

export const orderNoteSchema = z.object({
  note: multilineTextSchema()
    .min(1, "กรุณากรอกบันทึก")
    .max(MAX_NOTE_LENGTH, `ยาวได้ไม่เกิน ${MAX_NOTE_LENGTH.toLocaleString()} ตัวอักษร`),
})

export type OrderNoteValues = z.infer<typeof orderNoteSchema>
