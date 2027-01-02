import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { expect, it } from "vitest"

import NotFound from "./not-found"

it("บอกเป็นภาษาไทยว่าไม่พบหน้านี้ และพากลับหน้าแรกได้", () => {
  const html = renderToStaticMarkup(createElement(NotFound))
  expect(html).toContain("ไม่พบหน้านี้")
  expect(html).toContain('href="/"')
})
