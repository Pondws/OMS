import { z } from "zod"

import { listQuerySchema } from "../../shared/schemas/list-query"
import { sortQuery } from "../../shared/schemas/sort-query"
import { multilineTextSchema, requiredTextSchema, textSchema } from "../../shared/schemas/text"
import { customerSort } from "./customer.sort"

/** เบอร์ที่คัดลอกมาอาจใช้ขีดแบบอื่น เช่น – จึงตัดทุกแบบ */
export const stripPhone = (value: string) => value.replace(/[\s\p{Pd}]/gu, "")

const phoneMatching = (pattern: RegExp) =>
  z.string().transform(stripPhone).pipe(z.string().regex(pattern, "เบอร์โทรต้องเป็นตัวเลข 9–10 หลัก"))

const phoneSchema = phoneMatching(/^[0-9]{9,10}$/)

// ไม่ส่ง = คงค่าเดิม ส่วนค่าว่างหรือ null = ล้าง
export const optional = <T extends z.ZodType<string>>(schema: T) =>
  schema
    .transform((value) => value || null)
    .nullable()
    .optional()

export const optionalPhoneSchema = optional(phoneMatching(/^(?:[0-9]{9,10})?$/))

const isEmail = (value: string) => !value || z.email().safeParse(value).success

const createCustomerSchema = z.strictObject({
  name: requiredTextSchema("กรุณากรอกชื่อ").max(200),
  phone: phoneSchema,
  email: optional(textSchema().max(254).refine(isEmail, "รูปแบบอีเมลไม่ถูกต้อง")),
  allergies: optional(multilineTextSchema().max(500)),
  note: optional(multilineTextSchema().max(2000)),
})

export const customerSchema = {
  get: listQuerySchema
    .pick({ page: true, limit: true })
    .extend({ search: textSchema().max(200).optional() })
    .and(sortQuery(customerSort)),
  create: createCustomerSchema,
  update: createCustomerSchema.extend({
    updatedAt: z.iso.datetime().transform((value) => new Date(value)),
  }),
  delete: z
    .strictObject({
      /** ออเดอร์ที่มีเงินค้างซึ่งแสดงให้คนลบเห็นแล้ว */
      // ไม่ส่งมา = ยังไม่เห็นอะไร จึงลบได้เฉพาะลูกค้าที่ไม่มีเงินค้าง
      shownOrderIds: z.array(z.uuid("id ไม่ถูกต้อง").toLowerCase()).default([]),
    })
    .prefault({}),
  address: z.strictObject({
    label: optional(textSchema().max(100)),
    recipientName: requiredTextSchema("กรุณากรอกชื่อผู้รับ").max(200),
    recipientPhone: phoneSchema,
    address: multilineTextSchema().min(1, "กรุณากรอกที่อยู่").max(500),
    postalCode: optional(textSchema().regex(/^(?:[0-9]{5})?$/, "รหัสไปรษณีย์ต้องเป็นตัวเลข 5 หลัก")),
  }),
  addressParams: z.object({
    id: z.uuid("id ไม่ถูกต้อง"),
    addressId: z.uuid("id ไม่ถูกต้อง"),
  }),
}

export type GetCustomers = z.infer<typeof customerSchema.get>
export type CreateCustomer = z.infer<typeof customerSchema.create>
export type UpdateCustomer = z.infer<typeof customerSchema.update>
export type DeleteCustomer = z.infer<typeof customerSchema.delete>
export type AddressBody = z.infer<typeof customerSchema.address>
export type AddressParams = z.infer<typeof customerSchema.addressParams>
