// สร้างบัญชีผู้ใช้จากเครื่องผู้ดูแล เพราะปิดการสมัครผ่าน API แล้ว
// npm run user:create -- --email you@example.com --name "ชื่อ"
import { randomUUID } from "node:crypto"
import { createInterface } from "node:readline"
import { Writable } from "node:stream"
import { parseArgs } from "node:util"
import { z } from "zod"

import { auth } from "../src/lib/auth"
import { prisma } from "../src/lib/prisma"

// รับรหัสผ่านทาง stdin โดยไม่แสดงบนจอ และไม่ค้างใน history ของ shell
const askPassword = (label: string) =>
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

const main = async () => {
  const { values } = parseArgs({
    options: { email: { type: "string" }, name: { type: "string" } },
  })

  const email = z.email().safeParse(values.email?.trim().toLowerCase())
  const name = values.name?.trim()
  if (!email.success || !name) {
    throw new Error('วิธีใช้: npm run user:create -- --email you@example.com --name "ชื่อ"')
  }

  if (await prisma.user.findUnique({ where: { email: email.data } })) {
    throw new Error("มีผู้ใช้อีเมลนี้ในระบบแล้ว")
  }

  const { password: passwordContext } = await auth.$context
  const { minPasswordLength, maxPasswordLength } = passwordContext.config

  const password = await askPassword("รหัสผ่าน (ไม่แสดงบนจอ): ")
  if (password.length < minPasswordLength || password.length > maxPasswordLength) {
    throw new Error(`รหัสผ่านต้องยาว ${minPasswordLength}-${maxPasswordLength} ตัวอักษร`)
  }

  const id = randomUUID()
  await prisma.user.create({
    data: {
      id,
      email: email.data,
      name,
      accounts: {
        create: {
          accountId: id,
          providerId: "credential",
          password: await passwordContext.hash(password),
        },
      },
    },
  })

  console.log(`สร้างบัญชี ${email.data} แล้ว`)
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
