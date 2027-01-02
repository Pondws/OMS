"use client"

import { TriangleAlert } from "lucide-react"
import { useFormContext, useWatch } from "react-hook-form"

import { formatAmount, formatBaht } from "@/lib/format-money"
import { satangToText } from "@/lib/satang"

import { getSaving } from "./product-set.display"
import { getPriceSummary } from "./product-set.rules"
import type { ProductSetFormValues } from "./product-set.schema"

const baht = (satang: bigint | null) => (satang === null ? "–" : formatBaht(satangToText(satang)))

/** ตัวเลขของสิ่งที่กรอกอยู่ ยังไม่ต้องบันทึก */
export function SetPriceSummary() {
  const { control } = useFormContext<ProductSetFormValues>()
  const [price, groups] = useWatch({ control, name: ["price", "groups"] })
  const { minSeparate, maxSeparate, minSaving, maxPrice } = getPriceSummary({ price, groups })
  const isChoosable = groups.some(({ kind }) => kind === "CHOICE")
  const saving = getSaving(minSaving === null ? null : satangToText(minSaving), isChoosable)

  const separate =
    minSeparate === null || maxSeparate === null || minSeparate === maxSeparate
      ? baht(minSeparate)
      : `${baht(minSeparate)}–${formatAmount(satangToText(maxSeparate))}`

  const rows = [
    { label: "ราคาซื้อแยก", value: separate },
    {
      label: isChoosable ? "ประหยัดอย่างน้อย" : "ประหยัด",
      value: saving?.isWarning ? "ไม่ประหยัด" : baht(minSaving),
    },
    ...(isChoosable ? [{ label: "ราคาสูงสุดเมื่อบวกเพิ่ม", value: baht(maxPrice) }] : []),
  ]

  return (
    <div className="space-y-3 text-sm">
      <dl className="space-y-2">
        {rows.map(({ label, value }) => (
          <div key={label} className="flex flex-wrap justify-between gap-x-3">
            <dt className="text-muted-foreground-strong">{label}</dt>
            <dd className="font-medium tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      {saving?.isWarning && (
        <p
          role="status"
          className="flex items-start gap-1.5 rounded-sm bg-warning-soft p-2 text-warning"
        >
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          {saving.text} แต่ยังบันทึกได้
        </p>
      )}
      {minSeparate === null && (
        <p className="text-muted-foreground-strong">เพิ่มของในเซ็ตให้ครบก่อน ระบบจึงคิดราคาเทียบให้ได้</p>
      )}
    </div>
  )
}
