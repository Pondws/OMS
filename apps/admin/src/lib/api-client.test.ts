import { createServer, type Server } from "node:http"
import type { AddressInfo } from "node:net"
import { AxiosError } from "axios"
import { afterAll, beforeAll, describe, expect, it } from "vitest"

import { apiClient } from "./api-client"

describe("apiClient", () => {
  let server: Server
  let baseURL: string

  beforeAll(async () => {
    server = createServer((req, res) => {
      if (req.url === "/slow") return
      res.setHeader("Content-Type", "application/json")
      res.end(JSON.stringify({ data: [1] }))
    })
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve))
    baseURL = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  })

  afterAll(() => {
    server.closeAllConnections()
    server.close()
  })

  it("แปลงคำตอบ JSON ให้เป็น object", async () => {
    const res = await apiClient.get("/ok", { baseURL })
    expect(res.data).toEqual({ data: [1] })
  })

  it("หมดเวลาแล้วได้ ETIMEDOUT พร้อมข้อความให้ตรวจข้อมูลก่อน", async () => {
    await expect(apiClient.post("/slow", {}, { baseURL, timeout: 50 })).rejects.toMatchObject({
      code: AxiosError.ETIMEDOUT,
      message: expect.stringContaining("กรุณาตรวจสอบก่อนลองใหม่"),
    })
  })
})
