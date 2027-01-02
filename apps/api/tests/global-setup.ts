import { Client } from "pg"

import { TEST_DATABASE_URL } from "./test-env"

export default async function setup() {
  const client = new Client({ connectionString: TEST_DATABASE_URL })
  try {
    await client.connect()
    await client.query("SELECT request_id FROM order_activity LIMIT 0")
  } catch (cause) {
    throw new Error("ฐานข้อมูลเทสต์ยังไม่พร้อม เปิด container แล้วรัน npm run test:db ก่อน", {
      cause,
    })
  } finally {
    await client.end()
  }
}
