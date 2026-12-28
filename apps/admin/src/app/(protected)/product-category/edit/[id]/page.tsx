"use client"

import { useParams } from "next/navigation"

import { ProductCategoryForm } from "@/features/product-category"

export default function ProductCategoryEditPage() {
  const params = useParams()
  const id = params?.id as string

  return <ProductCategoryForm id={id} />
}
