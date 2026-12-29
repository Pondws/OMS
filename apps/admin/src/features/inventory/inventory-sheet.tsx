"use client"

import Image from "next/image"
import { useQuery } from "@tanstack/react-query"
import { isAxiosError } from "axios"
import { PackageX } from "lucide-react"

import { EmptyState } from "@/components/shared/empty-state"
import { ErrorState } from "@/components/shared/error-state"
import { FormSkeleton } from "@/components/shared/form-skeleton"
import { SideSheet } from "@/components/shared/side-sheet"
import { ActiveBadge } from "@/components/shared/status-badge"

import { InventoryAdjustForm } from "./inventory-adjust-form"
import { inventoryQueries } from "./inventory.queries"
import { RecentMovements } from "./recent-movements"
import { StockStatusBadge } from "./stock-status-badge"

type Props = {
  skuId: string | null
  onClose: () => void
}

export function InventorySheet({ skuId, onClose }: Props) {
  const {
    data: detail,
    isFetching,
    isError,
    error,
    refetch,
  } = useQuery(inventoryQueries.detail(skuId))

  const isNotFound = isError && isAxiosError(error) && error.response?.status === 404

  const title = detail
    ? `${detail.product.name}${detail.variantLabel ? ` · ${detail.variantLabel}` : ""}`
    : "ปรับสต็อก"

  return (
    <SideSheet
      open={!!skuId}
      onOpenChange={(open) => !open && onClose()}
      modal={false}
      closeOnOutsideClick={false}
      title={title}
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
          <>
            <ActiveBadge status={detail.status} activeText="เปิดขาย" inactiveText="ปิดขาย" />
            <StockStatusBadge status={detail.stockStatus} />
          </>
        )
      }
    >
      {isNotFound ? (
        <EmptyState
          icon={PackageX}
          title="ไม่พบ SKU นี้"
          description="SKU นี้อาจถูกลบไปแล้ว ปิดแผงแล้วเลือกใหม่จากตาราง"
        />
      ) : (
        isError && !detail && !isFetching && <ErrorState onRetry={refetch} />
      )}

      {!detail && isFetching && <FormSkeleton fields={3} />}

      {detail && (
        <div className="flex min-h-full flex-col gap-6">
          <div className="flex items-baseline justify-between rounded-md bg-muted px-4 py-3">
            <span className="text-sm text-muted-foreground-strong">สต็อกคงเหลือ</span>
            <span className="text-2xl font-bold tabular-nums">
              {detail.stock}
              <span className="ml-1 text-sm font-normal text-muted-foreground-strong">ชิ้น</span>
            </span>
          </div>

          <InventoryAdjustForm key={detail.id} skuId={detail.id} stock={detail.stock} />

          <RecentMovements skuId={detail.id} movements={detail.recentMovement} />
        </div>
      )}
    </SideSheet>
  )
}
