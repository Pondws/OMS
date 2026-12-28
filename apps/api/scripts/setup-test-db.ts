// สร้างหรืออัปเดตฐานข้อมูลเทสต์จาก migration ที่มีอยู่ ไม่แตะฐานข้อมูลใน .env
// npm run test:db
import { spawnSync } from "node:child_process"

import { TEST_DATABASE_URL } from "../tests/test-env"

const { status, error } = spawnSync("npx prisma migrate deploy", {
  shell: true,
  stdio: "inherit",
  env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL },
})

if (error) console.error(error.message)
process.exitCode = status ?? 1
