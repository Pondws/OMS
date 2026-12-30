// ตั้งแอดมินคนแรก หรือกู้คืนเมื่อไม่มีใครเข้าเป็นแอดมินได้
// npm run user:set-role -- --email you@example.com --role admin
import { parseArgs } from "node:util"

import { setUserRole } from "./user-account"
import { parseEmail, parseRole, ROLE_CHOICES, runScript } from "./user-input"

runScript(async () => {
  const { values } = parseArgs({
    options: { email: { type: "string" }, role: { type: "string" } },
  })

  const email = parseEmail(values.email)
  const role = parseRole(values.role)
  if (!email || !role) {
    throw new Error(`วิธีใช้: npm run user:set-role -- --email you@example.com --role ${ROLE_CHOICES}`)
  }

  await setUserRole(email, role)
  console.log(`ตั้ง ${email} เป็น ${role} แล้ว`)
})
