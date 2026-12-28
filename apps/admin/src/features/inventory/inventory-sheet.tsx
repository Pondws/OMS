"use client"

import Image from "next/image"
import { useQuery } from "@tanstack/react-query"

import { SideSheet } from "@/components/shared/side-sheet"
import { cn } from "@/lib/utils"

import { InventoryAdjustForm } from "./inventory-adjust-form"
import { inventoryApi } from "./inventory.api"
import { INVENTORY } from "./inventory.const"

// import { MovementItem } from "./MovementItem"

type Props = {
  skuId: string | null
  onClose: () => void
}

export function InventorySheet({ skuId, onClose }: Props) {
  const {
    data: detail,
    isPending,
    isError,
  } = useQuery({
    queryKey: INVENTORY.queryKey.detail(skuId ?? ""),
    queryFn: () => inventoryApi.getById(skuId!),
    enabled: !!skuId,
  })

  const title = detail
    ? `${detail.product.name}${detail.variantLabel ? ` · ${detail.variantLabel}` : ""}`
    : isError
      ? "ไม่พบ SKU นี้"
      : "กำลังโหลด..."

  return (
    <SideSheet
      open={!!skuId}
      onOpenChange={(open) => !open && onClose()}
      modal={false}
      closeOnOutsideClick={false}
      title={title}
      // description={detail && <span className="font-mono text-xs">{detail.sku}</span>}
      media={
        detail?.product.coverUrl ? (
          <Image
            src={detail.product.coverUrl}
            alt=""
            width={44}
            height={44}
            className="size-11 rounded-md object-cover"
          />
        ) : (
          <div className="size-11 rounded-md bg-muted" />
        )
      }
      meta={
        detail && (
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-xs font-medium",
              detail.status === "ACTIVE"
                ? "bg-green-100 text-green-700"
                : "bg-muted text-muted-foreground",
            )}
          >
            {detail.status === "ACTIVE" ? "เปิดขาย" : "ปิดขาย"}
          </span>
        )
      }
    >
      {isError && (
        <p className="text-sm text-muted-foreground">
          SKU นี้อาจถูกลบไปแล้ว ลองปิดแผงแล้วเลือกใหม่จากตาราง
        </p>
      )}

      {isPending && !isError && <p className="text-sm text-muted-foreground">กำลังโหลด...</p>}

      {detail && (
        <div className="space-y-6">
          <div className="flex items-baseline justify-between rounded-md bg-muted px-4 py-3">
            <span className="text-sm text-muted-foreground">สต็อกคงเหลือ</span>
            <span className="text-2xl font-bold tabular-nums">
              {detail.stock}
              <span className="ml-1 text-sm font-normal text-muted-foreground">ชิ้น</span>
            </span>
          </div>

          <InventoryAdjustForm key={detail.id} skuId={detail.id} stock={detail.stock} />

          {/* <section className="border-t pt-4">
            <h3 className="mb-1 text-sm font-semibold">ล่าสุด</h3>
            {detail.recentMovements.length > 0 ? (
              detail.recentMovements.map((m) => <MovementItem key={m.id} movement={m} />)
            ) : (
              <p className="py-2 text-sm text-muted-foreground">ยังไม่มีประวัติ</p>
            )}
          </section> */}
        </div>
      )}
    </SideSheet>
  )
}
