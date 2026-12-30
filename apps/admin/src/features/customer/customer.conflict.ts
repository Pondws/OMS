import { isAxiosError } from "axios"

import { getFieldError, isConflictError } from "@/lib/handle-error"

import { customerResponse } from "./customer.response"

/** ลูกค้าเดิมที่ใช้เบอร์ที่กรอกอยู่แล้ว */
export const getPhoneOwner = (error: unknown) =>
  isAxiosError(error) && getFieldError(error, "phone")
    ? customerResponse.phoneOwner.safeParse(error.response?.data).data?.data
    : undefined

/** 409 ที่ไม่ใช่เบอร์ซ้ำ คือมีคนแก้ไปก่อน */
export const isStaleError = (error: unknown) =>
  isConflictError(error) && !getFieldError(error, "phone")
