"use client"

import { useParams } from "next/navigation"

import { VariantAttributeForm } from "@/features/variant-attribute"

export default function ProductTagEditPage() {
  const params = useParams()
  const id = params.id

  return <VariantAttributeForm id={id as string} />
}
