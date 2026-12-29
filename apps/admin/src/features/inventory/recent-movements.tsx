import Link from "next/link"

import { formatThaiDateTime } from "@/lib/day"

import { INVENTORY, MOVEMENT_REASON_TEXT } from "./inventory.const"
import { InventoryType } from "./inventory.types"
import { MovementDelta } from "./movement-delta"

type Props = {
  skuId: string
  movements: InventoryType.Movement[]
}

export function RecentMovements({ skuId, movements }: Props) {
  return (
    <section aria-labelledby="recent-movements" className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <h3 id="recent-movements" className="text-sm font-medium">
          ประวัติล่าสุด
        </h3>
        <Link
          href={INVENTORY.movementsPath(skuId)}
          className="rounded-sm text-sm text-link underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          ดูทั้งหมด
        </Link>
      </div>

      {movements.length === 0 ? (
        <p className="text-sm text-muted-foreground">ยังไม่มีประวัติ</p>
      ) : (
        <ul className="divide-y rounded-md border text-sm">
          {movements.map((movement) => (
            <li key={movement.id} className="flex items-center justify-between gap-3 px-3 py-2">
              <div className="min-w-0">
                <div>{MOVEMENT_REASON_TEXT[movement.reason]}</div>
                <div className="text-xs text-muted-foreground tabular-nums">
                  {formatThaiDateTime(movement.createdAt)}
                </div>
              </div>
              <div className="text-right tabular-nums">
                <MovementDelta delta={movement.delta} />
                <div className="text-xs text-muted-foreground">คงเหลือ {movement.stockAfter}</div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
