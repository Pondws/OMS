import { createElement } from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { AxiosError, type AxiosResponse } from "axios"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"

import { ProductForm } from "@/features/product"
import { PRODUCT_CATEGORY, ProductCategoryForm } from "@/features/product-category"
import { PRODUCT_SET, ProductSetForm } from "@/features/product-set"
import { PRODUCT_TAG, ProductTagForm } from "@/features/product-tag"
import { PRODUCT } from "@/features/product/product.const"
import { VARIANT_ATTRIBUTE, VariantAttributeForm } from "@/features/variant-attribute"

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }))
vi.mock("@/hooks/use-me", () => ({ useCan: () => true, useMe: () => ({}) }))

const PAGES = [
  { config: PRODUCT, Form: ProductForm, title: "ไม่พบสินค้านี้" },
  { config: PRODUCT_SET, Form: ProductSetForm, title: "ไม่พบเซ็ตสินค้านี้" },
  { config: PRODUCT_CATEGORY, Form: ProductCategoryForm, title: "ไม่พบหมวดหมู่สินค้านี้" },
  { config: PRODUCT_TAG, Form: ProductTagForm, title: "ไม่พบแท็กสินค้านี้" },
  { config: VARIANT_ATTRIBUTE, Form: VariantAttributeForm, title: "ไม่พบคุณลักษณะนี้" },
]

describe.each(PAGES)("$config.path.list/:id", ({ config, Form, title }) => {
  const renderAfterLoadFailed = (status?: number) => {
    const client = new QueryClient({ defaultOptions: { queries: { retryOnMount: false } } })
    const response = status ? ({ status, data: {} } as AxiosResponse) : undefined
    client
      .getQueryCache()
      .build(client, { queryKey: config.queryKey.detail("a") })
      .setState({
        status: "error",
        error: new AxiosError("failed", undefined, undefined, undefined, response),
      })
    return renderToStaticMarkup(
      createElement(QueryClientProvider, { client }, createElement(Form, { id: "a" })),
    )
  }

  it.each([400, 404])("API ตอบ %i บอกว่าไม่พบพร้อมปุ่มกลับ และไม่ให้ลองซ้ำ", (status) => {
    const html = renderAfterLoadFailed(status)
    expect(html).toContain(title)
    expect(html).toContain(`href="${config.path.list}"`)
    expect(html).not.toContain("ลองอีกครั้ง")
  })

  it.each([500, undefined])("โหลดไม่สำเร็จ (%s) ยังให้ลองอีกครั้งได้", (status) => {
    const html = renderAfterLoadFailed(status)
    expect(html).toContain("ลองอีกครั้ง")
    expect(html).not.toContain(title)
  })
})
