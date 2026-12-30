import { z } from "zod"

import { multilineTextSchema, requiredTextSchema, textSchema } from "@/lib/text-schema"

import { isPhone, stripPhone } from "./customer.phone"

const tooLong = (max: number) => `ยาวได้ไม่เกิน ${max.toLocaleString()} ตัวอักษร`

// ความยาวต้องตรงกับ customer.schema.ts ของ API
export const CUSTOMER_LENGTH = { name: 200, email: 254, allergies: 500, note: 2000 }
export const ADDRESS_LENGTH = { label: 100, recipientName: 200, address: 500, postalCode: 5 }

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
  name: requiredTextSchema("กรุณากรอกชื่อ").max(CUSTOMER_LENGTH.name, tooLong(CUSTOMER_LENGTH.name)),
  phone: phoneSchema,
  email: textSchema()
    .max(CUSTOMER_LENGTH.email, tooLong(CUSTOMER_LENGTH.email))
    .refine((value) => !value || z.email().safeParse(value).success, "รูปแบบอีเมลไม่ถูกต้อง"),
  allergies: multilineTextSchema().max(
    CUSTOMER_LENGTH.allergies,
    tooLong(CUSTOMER_LENGTH.allergies),
  ),
  note: multilineTextSchema().max(CUSTOMER_LENGTH.note, tooLong(CUSTOMER_LENGTH.note)),
})

export const addressFormSchema = z.object({
  label: textSchema().max(ADDRESS_LENGTH.label, tooLong(ADDRESS_LENGTH.label)),
  recipientName: requiredTextSchema("กรุณากรอกชื่อผู้รับ").max(
    ADDRESS_LENGTH.recipientName,
    tooLong(ADDRESS_LENGTH.recipientName),
  ),
  recipientPhone: phoneSchema,
  address: multilineTextSchema()
    .min(1, "กรุณากรอกที่อยู่")
    .max(ADDRESS_LENGTH.address, tooLong(ADDRESS_LENGTH.address)),
  postalCode: textSchema().regex(/^(?:[0-9]{5})?$/, "รหัสไปรษณีย์ต้องเป็นตัวเลข 5 หลัก"),
})

export type CustomerFormValues = z.infer<typeof customerFormSchema>
export type AddressFormValues = z.infer<typeof addressFormSchema>
