import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { expect, it } from "vitest"

import { Calendar } from "./calendar"

it("ปุ่มและวันในปฏิทินอ่านออกเสียงเป็นภาษาไทย", () => {
  const html = renderToStaticMarkup(
    createElement(Calendar, {
      mode: "single",
      defaultMonth: new Date(2027, 0, 1),
      selected: new Date(2027, 0, 2),
    }),
  )
  const labels = [...html.matchAll(/aria-label="([^"]*)"/g)].map(([, label]) => label)
  expect(labels).toContain("ไปเดือนถัดไป")
  expect(labels.filter((label) => /[a-z]/i.test(label))).toEqual([])
})
