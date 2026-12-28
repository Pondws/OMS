// ค่าตรงกับ compose.yaml ถ้าใช้ฐานอื่นให้ตั้ง TEST_DATABASE_URL ใน shell
export const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? "postgresql://oms:oms@127.0.0.1:5432/oms_test"

// เทสต์ล้างข้อมูลทุกครั้ง จึงห้ามต่อฐานข้อมูลที่ใช้งานจริง
if (!new URL(TEST_DATABASE_URL).pathname.endsWith("_test")) {
  throw new Error("ชื่อฐานข้อมูลสำหรับเทสต์ต้องลงท้ายด้วย _test")
}

// ตั้งครบทุกตัวเพื่อไม่ให้ dotenv ดึงค่าจริงจาก .env มาใช้
export const testEnv = {
  DATABASE_URL: TEST_DATABASE_URL,
  FRONTEND_URL: "http://localhost:3000",
  BETTER_AUTH_URL: "http://localhost:8080",
  BETTER_AUTH_SECRET: "test-only-secret-not-used-anywhere-else",
  SUPABASE_URL: "http://localhost:54321",
  SUPABASE_SERVICE_ROLE_KEY: "test-only-key",
}
