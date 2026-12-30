// ตั้งรหัสผ่านใหม่ให้คนที่ลืม เพราะระบบยังส่งอีเมลไม่ได้
// npm run user:reset-password -- --email you@example.com
import { parseArgs } from "node:util"

import { resetUserPassword } from "./user-account"
import { askPasswordHash, parseEmail, runScript } from "./user-input"

runScript(async () => {
  const { values } = parseArgs({ options: { email: { type: "string" } } })

  const email = parseEmail(values.email)
  if (!email) {
    throw new Error("วิธีใช้: npm run user:reset-password -- --email you@example.com")
  }

  await resetUserPassword(email, await askPasswordHash())
  console.log(`ตั้งรหัสผ่านใหม่ให้ ${email} และออกจากระบบทุกเครื่องแล้ว`)
})
