import { createElement } from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { renderToStaticMarkup } from "react-dom/server"
import { expect, it, vi } from "vitest"

import LoginPage from "./page"

vi.mock("next/navigation", () => ({ useRouter: () => ({}) }))
vi.mock("next/image", () => ({ default: () => null }))

// เบราว์เซอร์ส่งฟอร์มเองได้ก่อน JavaScript พร้อม แล้วรหัสผ่านจะไปอยู่ใน URL
it("HTML จากเซิร์ฟเวอร์ส่งฟอร์มไม่ได้ และไม่ใช้ GET", () => {
  const client = new QueryClient()
  const html = renderToStaticMarkup(
    createElement(QueryClientProvider, { client }, createElement(LoginPage)),
  )

  expect(html).toMatch(/<button(?=[^>]*type="submit")(?=[^>]* disabled="")/)
  expect(html).toMatch(/<form[^>]*method="post"/)
})
