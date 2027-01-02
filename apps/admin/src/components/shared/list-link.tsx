"use client"

import Link from "next/link"
import type { ComponentProps } from "react"

import { useListPath } from "@/hooks/use-list-path"

/** ลิงก์กลับไปหน้าก่อนหน้า ถ้าเป็นรายการจะคงตัวกรองที่ใช้ล่าสุดไว้ */
export function ListLink({ href, ...props }: ComponentProps<typeof Link> & { href: string }) {
  return <Link href={useListPath(href)} {...props} />
}
