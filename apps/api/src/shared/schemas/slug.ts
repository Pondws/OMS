import { z } from "zod"

export const slugSchema = z
  .string()
  .trim()
  .min(1, "กรุณากรอก slug")
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "ใช้ได้เฉพาะ a-z, 0-9 และขีด (-)")
