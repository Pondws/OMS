import { createInterface } from "node:readline"
import { Writable } from "node:stream"
import { z } from "zod"

import { UserRole } from "../generated/prisma/client"
import { auth } from "../src/lib/auth"
import { prisma } from "../src/lib/prisma"

export const ROLE_CHOICES = Object.values(UserRole).join("|").toLowerCase()

export const parseEmail = (value: string | undefined) =>
  z.email().safeParse(value?.trim().toLowerCase()).data

export const parseRole = (value: string | undefined) =>
  z.enum(UserRole).safeParse(value?.trim().toUpperCase()).data

// รับรหัสผ่านทาง stdin โดยไม่แสดงบนจอ และไม่ค้างใน history ของ shell
const askHidden = (label: string) =>
  new Promise<string>((resolve, reject) => {
    process.stdout.write(label)
    const rl = createInterface({
      input: process.stdin,
      output: new Writable({ write: (_chunk, _encoding, done) => done() }),
      terminal: process.stdin.isTTY,
    })
    let answer: string | undefined
    rl.once("line", (line) => {
      answer = line
      rl.close()
    })
    rl.once("close", () => {
      process.stdout.write("\n")
      if (answer === undefined) reject(new Error("ยกเลิกแล้ว"))
      else resolve(answer)
    })
  })

export const askPasswordHash = async () => {
  const { password: passwordContext } = await auth.$context
  const { minPasswordLength, maxPasswordLength } = passwordContext.config

  const password = await askHidden("รหัสผ่าน (ไม่แสดงบนจอ): ")
  if (password.length < minPasswordLength || password.length > maxPasswordLength) {
    throw new Error(`รหัสผ่านต้องยาว ${minPasswordLength}-${maxPasswordLength} ตัวอักษร`)
  }
  return passwordContext.hash(password)
}

export const runScript = (main: () => Promise<void>) =>
  main()
    .catch((error) => {
      console.error(error instanceof Error ? error.message : error)
      process.exitCode = 1
    })
    .finally(() => prisma.$disconnect())
