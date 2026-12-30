// สร้างบัญชีผู้ใช้จากเครื่องผู้ดูแล เพราะปิดการสมัครผ่าน API แล้ว
// npm run user:create -- --email you@example.com --name "ชื่อ" --role staff
import { randomUUID } from "node:crypto"
import { parseArgs } from "node:util"

import { prisma } from "../src/lib/prisma"
import { askPasswordHash, parseEmail, parseRole, ROLE_CHOICES, runScript } from "./user-input"

runScript(async () => {
  const { values } = parseArgs({
    options: { email: { type: "string" }, name: { type: "string" }, role: { type: "string" } },
  })

  const email = parseEmail(values.email)
  const name = values.name?.trim()
  const role = parseRole(values.role)
  if (!email || !name || !role) {
    throw new Error(
      `วิธีใช้: npm run user:create -- --email you@example.com --name "ชื่อ" --role ${ROLE_CHOICES}`,
    )
  }

  if (await prisma.user.findUnique({ where: { email } })) {
    throw new Error("มีผู้ใช้อีเมลนี้ในระบบแล้ว")
  }

  const password = await askPasswordHash()
  const id = randomUUID()
  await prisma.user.create({
    data: {
      id,
      email,
      name,
      role,
      accounts: { create: { accountId: id, providerId: "credential", password } },
    },
  })

  console.log(`สร้างบัญชี ${email} (${role}) แล้ว`)
})
