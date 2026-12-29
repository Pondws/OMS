import { Client } from "pg"

import { TEST_DATABASE_URL } from "./test-env"

export default async function setup() {
  const client = new Client({ connectionString: TEST_DATABASE_URL })
  try {
    await client.connect()
    await client.query("SELECT 'variant_option_attribute_id_code_key'::regclass")
  } catch (cause) {
    throw new Error("ฐานข้อมูลเทสต์ยังไม่พร้อม เปิด container แล้วรัน npm run test:db ก่อน", {
      cause,
    })
  } finally {
    await client.end()
  }
}
