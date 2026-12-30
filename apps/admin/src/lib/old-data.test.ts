import { QueryClient, QueryObserver } from "@tanstack/react-query"
import { expect, it, vi } from "vitest"

import { isShowingOldData } from "./old-data"

it("โหลดใหม่ไม่สำเร็จแต่ยังมีข้อมูลเดิม ต้องบอกว่าข้อมูลอาจเก่า จนกว่าจะโหลดได้", async () => {
  const queryFn = vi.fn().mockResolvedValue("ใหม่").mockRejectedValueOnce(new Error("ล่ม"))
  const client = new QueryClient()
  client.setQueryData(["x"], "เดิม")
  const observer = new QueryObserver(client, { queryKey: ["x"], queryFn, retry: false })
  expect(isShowingOldData(observer.getCurrentResult())).toBe(false)

  const failed = await observer.refetch()
  expect(failed.data).toBe("เดิม")
  expect(isShowingOldData(failed)).toBe(true)
  expect(isShowingOldData(await observer.refetch())).toBe(false)
})

it("ออฟไลน์อยู่จึงยังโหลดใหม่ไม่ได้ ถือว่าข้อมูลอาจเก่า", () => {
  expect(isShowingOldData({ isRefetchError: false, isPaused: true })).toBe(true)
})
