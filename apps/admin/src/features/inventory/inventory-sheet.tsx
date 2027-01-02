"use client"

import { useQuery } from "@tanstack/react-query"
import { isAxiosError } from "axios"
import { PackageX } from "lucide-react"

import { EmptyState } from "@/components/shared/empty-state"
import { ErrorState } from "@/components/shared/error-state"
import { FormSkeleton } from "@/components/shared/form-skeleton"
import { SideSheet } from "@/components/shared/side-sheet"
import { ActiveBadge } from "@/components/shared/status-badge"
import { Thumbnail } from "@/components/shared/thumbnail"
import { useAllowedSinceOpen } from "@/hooks/use-allowed-since-open"
import { useCan } from "@/hooks/use-me"
import { VIEW_ONLY_TEXT } from "@/lib/permissions"

import { AvailableStock } from "./available-stock"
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
    isFetchedAfterMount,
    isError,
    error,
    refetch,
  } = useQuery(inventoryQueries.detail(skuId))

  const canAdjust = useCan("inventory", "edit")
  // เพิ่งเสียสิทธิ์ ฟอร์มยังอยู่เพื่อไม่ให้สิ่งที่กรอกหาย
  const showForm = useAllowedSinceOpen(skuId, canAdjust)

  const isNotFound = isError && isAxiosError(error) && error.response?.status === 404

  const title = detail
    ? `${detail.product.name}${detail.variantLabel ? ` · ${detail.variantLabel}` : ""}`
    : showForm
      ? "ปรับสต็อก"
      : "สต็อกสินค้า"

  return (
    <SideSheet
      open={!!skuId}
      onClose={onClose}
      modal={false}
      // กดแถวอื่นแล้วแผงเปลี่ยนเป็นของแถวนั้น
      switchOn="tbody tr"
      title={title}
      media={<Thumbnail url={detail?.product.coverUrl} size="lg" />}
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
          <div className="rounded-md bg-muted px-4 py-3">
            <div className="flex items-baseline justify-between">
              <span className="text-sm text-muted-foreground-strong">สต็อกคงเหลือ</span>
              <span className="text-2xl font-bold tabular-nums">
                {detail.stock}
                <span className="ml-1 text-sm font-normal text-muted-foreground-strong">ชิ้น</span>
              </span>
            </div>
            <dl className="mt-2 space-y-1 border-t pt-2 text-sm tabular-nums">
              <div className="flex justify-between">
                <dt className="text-muted-foreground-strong">จองในออเดอร์ที่ยังไม่ตัดสต็อก</dt>
                <dd>{detail.reserved.toLocaleString()}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground-strong">เหลือขาย</dt>
                <dd className="font-semibold">
                  <AvailableStock stock={detail.stock} reserved={detail.reserved} />
                </dd>
              </div>
            </dl>
          </div>

          {showForm ? (
            <InventoryAdjustForm
              key={detail.id}
              skuId={detail.id}
              stock={detail.stock}
              isLoaded={isFetchedAfterMount}
              canAdjust={canAdjust}
            />
          ) : (
            <div className="text-sm text-muted-foreground">
              <p>{VIEW_ONLY_TEXT}</p>
              <p>ติดต่อแอดมินหากต้องปรับสต็อก</p>
            </div>
          )}

          <RecentMovements skuId={detail.id} movements={detail.recentMovement} />
        </div>
      )}
    </SideSheet>
  )
}
