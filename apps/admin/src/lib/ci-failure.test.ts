import { expect, it } from "vitest"

// จงใจให้พังเพื่อทดสอบ branch protection ห้าม merge
it("CI ต้องกันไม่ให้ merge", () => {
  expect(true).toBe(false)
})
