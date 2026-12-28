"use client"

import { useParams } from "next/navigation"

import { ProductTagForm } from "@/features/product-tag"

export default function ProductTagEditPage() {
  const params = useParams()
  const id = params?.id as string

  return <ProductTagForm id={id} />
}
