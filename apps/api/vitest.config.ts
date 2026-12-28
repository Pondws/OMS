import { defineConfig } from "vitest/config"

import { testEnv } from "./tests/test-env"

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    globalSetup: "./tests/global-setup.ts",
    env: testEnv,
    // ทุกไฟล์ใช้ฐานข้อมูลเดียวกัน
    fileParallelism: false,
  },
})
