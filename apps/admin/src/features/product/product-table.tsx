"use client"

import { useRouter } from "next/navigation"
import { Package, Plus } from "lucide-react"

import { Header } from "@/components/layout/header"
import { EmptyState } from "@/components/shared/empty-state"
import { Button } from "@/components/ui/button"

import { PRODUCT } from "./product.const"

export function ProductTable() {
  const router = useRouter()

  return (
    <div className="p-4">
      <Header
        title={PRODUCT.name}
        actionButton={
          <Button onClick={() => router.push(PRODUCT.path.create)}>
            <Plus />
            {PRODUCT.text("create")}
          </Button>
        }
      />

      <EmptyState
        icon={Package}
        title="ยังดูรายการสินค้าไม่ได้"
        description="หน้ารายการสินค้ายังทำไม่เสร็จ ตอนนี้สร้างสินค้าใหม่ได้ และดูรหัส SKU ได้ที่สต็อกสินค้า"
      />
    </div>
  )
}
