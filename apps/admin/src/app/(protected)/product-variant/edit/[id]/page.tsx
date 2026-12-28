"use client"

import { VariantAttributeForm } from "@/features/variant-attribute"
import { useParams } from "next/navigation"

export default function ProductTagEditPage() {
  const params = useParams()
  const id = params.id

  return <VariantAttributeForm id={id as string} />
}
