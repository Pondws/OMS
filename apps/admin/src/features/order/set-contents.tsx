import { formatBaht } from "@/lib/format-money"

import { getSetGroups } from "./order.display"
import type { OrderType } from "./order.types"

type Component = Pick<
  OrderType.Item["components"][number],
  "groupName" | "name" | "variantLabel" | "quantity" | "extraPrice"
>

export function SetContents({ components }: { components: Component[] }) {
  return (
    <div className="space-y-2 rounded-md bg-muted p-3 text-sm wrap-anywhere">
      <p className="font-semibold">ของใน 1 เซ็ต</p>
      {getSetGroups(components).map((group) => (
        <div key={group.name}>
          {group.name && <p className="text-muted-foreground-strong">{group.name}</p>}
          <ul>
            {group.components.map(({ name, variantLabel, quantity, extraPrice }, index) => (
              // ของในเซ็ตไม่มี id และลำดับมาจาก API
              <li key={index} className="flex items-start justify-between gap-4">
                <span className="min-w-0">
                  {name}
                  {variantLabel && ` (${variantLabel})`}
                  {Number(extraPrice) > 0 && (
                    <span className="text-muted-foreground-strong">
                      {" "}
                      +{formatBaht(extraPrice)} ต่อชิ้น
                    </span>
                  )}
                </span>
                <span className="shrink-0 tabular-nums">{quantity.toLocaleString()} ชิ้น</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}
