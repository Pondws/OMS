import { z } from "zod"

import { multilineTextSchema, requiredTextSchema, textSchema } from "@/lib/text-schema"

import { isPhone, stripPhone } from "./customer.phone"

const tooLong = (max: number) => `ยาวได้ไม่เกิน ${max.toLocaleString()} ตัวอักษร`

const phoneSchema = z
  .string()
  .transform(stripPhone)
  .pipe(
    z.string().superRefine((value, ctx) => {
      if (isPhone(value)) return
      ctx.addIssue({
        code: "custom",
        message: value ? "เบอร์โทรต้องเป็นตัวเลข 9–10 หลัก" : "กรุณากรอกเบอร์โทร",
      })
    }),
  )

export const customerFormSchema = z.object({
  name: requiredTextSchema("กรุณากรอกชื่อ").max(200, tooLong(200)),
  phone: phoneSchema,
  email: textSchema()
    .max(254, tooLong(254))
    .refine((value) => !value || z.email().safeParse(value).success, "รูปแบบอีเมลไม่ถูกต้อง"),
  allergies: multilineTextSchema().max(500, tooLong(500)),
  note: multilineTextSchema().max(2000, tooLong(2000)),
})

export const addressFormSchema = z.object({
  label: textSchema().max(100, tooLong(100)),
  recipientName: requiredTextSchema("กรุณากรอกชื่อผู้รับ").max(200, tooLong(200)),
  recipientPhone: phoneSchema,
  address: multilineTextSchema().min(1, "กรุณากรอกที่อยู่").max(500, tooLong(500)),
  postalCode: textSchema().regex(/^(?:[0-9]{5})?$/, "รหัสไปรษณีย์ต้องเป็นตัวเลข 5 หลัก"),
})

export type CustomerFormValues = z.infer<typeof customerFormSchema>
export type AddressFormValues = z.infer<typeof addressFormSchema>
