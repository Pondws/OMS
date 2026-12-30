import { expect, it } from "vitest"

import { pickImages } from "./pick-images"

const file = (name: string, size = 1) => ({ name, size }) as File

it("ตัดรูปที่ใหญ่เกินและที่เกินจำนวน พร้อมบอกเหตุผล", () => {
  const big = file("big.png", 5 * 1024 * 1024 + 1)
  const { files, problems } = pickImages([big, file("a"), file("b"), file("c")], 2)
  expect(files.map(({ name }) => name)).toEqual(["a", "b"])
  expect(problems).toEqual(["รูปต้องมีขนาดไม่เกิน 5 MB: big.png", "เพิ่มได้อีก 2 รูป รูปที่เกินไม่ถูกอัปโหลด"])
})

it("รูปที่ผ่านทั้งหมดไม่มีข้อความ", () => {
  expect(pickImages([file("a")], 10)).toEqual({ files: [file("a")], problems: [] })
})
