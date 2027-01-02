"use client"

import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import isEqual from "lodash/isEqual"
import { PackageX } from "lucide-react"

import { ChoiceGroup } from "@/components/shared/choice-group"
import { EmptyState } from "@/components/shared/empty-state"
import { ErrorState } from "@/components/shared/error-state"
import { FieldMessage } from "@/components/shared/field-message"
import { FormSkeleton } from "@/components/shared/form-skeleton"
import { SideSheet, useSheetGuard } from "@/components/shared/side-sheet"
import { Thumbnail } from "@/components/shared/thumbnail"
import { Button } from "@/components/ui/button"
import { useFocusInvalid } from "@/hooks/use-focus-invalid"
import { formatBaht } from "@/lib/format-money"
import { isNotFoundError } from "@/lib/handle-error"
import { cn } from "@/lib/utils"

import { parseQuantity } from "./order-form.items"
import {
  getCarriedPicks,
  getChoicePrice,
  getDefaultPicks,
  getGroupIssue,
  getMaxPick,
  getPickedCount,
  getPriceChangeText,
  isFixedSet,
  type SetPicks,
} from "./order-form.sets"
import type { SavedSetItem, SetItem } from "./order-form.values"
import { orderQueries } from "./order.queries"
import type { OrderType } from "./order.types"
import { QuantityField } from "./quantity-field"

export type SetChoosing =
  | {
      set: OrderType.SellableSet
      /** มี = แก้รายการนี้ */
      item?: SetItem
    }
  /** เซ็ตที่บันทึกแล้ว ต้องโหลดเซ็ตล่าสุดก่อน */
  | { set?: undefined; item: SavedSetItem }

type OnSave = (set: OrderType.SellableSet, picks: SetPicks) => void

const getOptionName = ({ productName, variantLabel }: OrderType.SetOption) =>
  variantLabel ? `${productName} (${variantLabel})` : productName

function OptionHint({ option }: { option: OrderType.SetOption }) {
  const { extraPrice, isSellable } = option
  const available = option.stock - option.reserved

  return (
    <span className="tabular-nums">
      {Number(extraPrice) > 0 && `+${formatBaht(extraPrice)} ต่อชิ้น · `}
      {!isSellable && "ปิดการขาย เลือกไม่ได้"}
      {isSellable && available > 0 && `เหลือ ${available.toLocaleString()}`}
      {isSellable && available <= 0 && <span className="text-warning">ไม่เหลือ</span>}
    </span>
  )
}

function FixedItems({ groups }: { groups: OrderType.SetGroup[] }) {
  if (groups.length === 0) return null

  return (
    <section aria-label="ของที่มีในทุกเซ็ต" className="rounded-md bg-muted p-3 text-sm">
      <p className="mb-1 font-medium">ของที่มีในทุกเซ็ต</p>
      <ul>
        {groups.map(({ id, pickCount, options }) => (
          <li key={id} className="flex justify-between gap-4">
            <span className="min-w-0 wrap-anywhere">{options.map(getOptionName).join(", ")}</span>
            <span className="shrink-0 tabular-nums">{pickCount.toLocaleString()} ชิ้น</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

type GroupProps = {
  group: OrderType.SetGroup
  picks: SetPicks
  error?: string
  onPick: (picked: Record<string, number>) => void
}

function SingleGroup({ group, picks, error, onPick }: GroupProps) {
  return (
    <ChoiceGroup
      legend={`${group.name} (เลือก 1 ชิ้น)`}
      className="flex-col *:scroll-mb-36"
      choices={group.options.map((option) => ({
        value: option.skuId,
        label: getOptionName(option),
        hint: <OptionHint option={option} />,
        disabled: !option.isSellable,
      }))}
      value={Object.keys(picks[group.id] ?? {})[0] ?? ""}
      onChange={(skuId) => onPick({ [skuId]: 1 })}
      error={error}
    />
  )
}

function MultipleGroup({ group, picks, error, onPick }: GroupProps) {
  const { name, pickCount, maxPerOption, options } = group
  const picked = picks[group.id] ?? {}
  const limitText =
    maxPerOption !== null && maxPerOption < pickCount
      ? ` แบบเดิมซ้ำได้ไม่เกิน ${maxPerOption.toLocaleString()}`
      : ""

  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-sm font-medium">
        {name} (เลือก {pickCount.toLocaleString()} ชิ้น{limitText})
      </legend>
      <p className="text-sm text-muted-foreground-strong tabular-nums">
        เลือกแล้ว {getPickedCount(group, picks).toLocaleString()} จาก {pickCount.toLocaleString()}
      </p>
      <FieldMessage message={error} />
      <ul className="divide-y">
        {options.map((option) => {
          const optionName = getOptionName(option)
          return (
            <li key={option.skuId} className="flex items-center gap-3 py-2 *:scroll-mb-36">
              <Thumbnail url={option.coverUrl} />
              <div
                className={cn(
                  "min-w-0 flex-1 text-sm wrap-anywhere",
                  !option.isSellable && "opacity-60",
                )}
              >
                <p className="font-medium">{optionName}</p>
                <p className="text-muted-foreground-strong">
                  <OptionHint option={option} />
                </p>
              </div>
              {option.isSellable && (
                <QuantityField
                  itemName={optionName}
                  value={String(picked[option.skuId] ?? 0)}
                  min={0}
                  max={getMaxPick(group, picks, option.skuId)}
                  onChange={(value) => onPick({ ...picked, [option.skuId]: parseQuantity(value) })}
                />
              )}
            </li>
          )
        })}
      </ul>
    </fieldset>
  )
}

type FormProps = {
  set: OrderType.SellableSet
  item?: SetItem | SavedSetItem
  onSave: OnSave
}

function SetChoiceForm({ set, item, onSave }: FormProps) {
  const [initialPicks] = useState(() =>
    item ? getCarriedPicks(set, item.components) : getDefaultPicks(set),
  )
  const [picks, setPicks] = useState(initialPicks)
  const [isSubmitted, setIsSubmitted] = useState(false)
  const { ref, focusInvalid } = useFocusInvalid<HTMLFormElement>()
  useSheetGuard({ isDirty: !isEqual(picks, initialPicks), isBusy: false })

  const issues = set.groups.map((group) => getGroupIssue(group, picks))
  const pending = issues.filter((issue) => issue !== null)
  const { price, previousPrice, isSame } = getChoicePrice(set, picks, item)
  // ยังเลือกไม่ครบ ราคาใหม่ยังไม่ใช่ราคาที่จะได้จริง
  const priceChange = pending.length === 0 ? getPriceChangeText(previousPrice, price) : null

  return (
    <form
      ref={ref}
      noValidate
      className="-mb-5 flex min-h-full flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault()
        if (pending.length === 0) {
          onSave(set, picks)
          return
        }
        setIsSubmitted(true)
        focusInvalid()
      }}
    >
      <FixedItems groups={set.groups.filter(({ isFixed }) => isFixed)} />
      {set.groups.map((group, index) => {
        if (group.isFixed) return null
        const Group = group.pickCount === 1 ? SingleGroup : MultipleGroup
        return (
          <Group
            key={group.id}
            group={group}
            picks={picks}
            error={(isSubmitted && issues[index]) || undefined}
            onPick={(picked) => setPicks((current) => ({ ...current, [group.id]: picked }))}
          />
        )
      })}

      {/* ระยะติดขอบนับจากในช่องว่าง p-5 ของแผง */}
      <div className="sticky -bottom-5 z-10 -mx-5 mt-auto space-y-3 border-t bg-background p-4">
        <div role="status" className="space-y-1 text-sm">
          <p className="flex items-baseline justify-between gap-4">
            <span>ราคาต่อเซ็ต</span>
            <span className="text-lg font-semibold tabular-nums">{formatBaht(price)}</span>
          </p>
          {priceChange && <p className="text-right text-warning tabular-nums">{priceChange}</p>}
          {isSame && (
            <p className="text-right text-muted-foreground-strong">ของเหมือนเดิม ใช้ราคาตอนสั่ง</p>
          )}
          {pending.map((issue) => (
            <p key={issue} className="text-muted-foreground-strong">
              {issue}
            </p>
          ))}
        </div>
        <Button type="submit" className="w-full">
          {item ? "ใช้ของที่เลือก" : "เพิ่มในออเดอร์"}
        </Button>
      </div>
    </form>
  )
}

type LatestProps = { item: SavedSetItem; onSave: OnSave }

function LatestSetForm({ item, onSave }: LatestProps) {
  const {
    data: set,
    error,
    isFetching,
    isPaused,
    refetch,
  } = useQuery(orderQueries.sellableSet(item.setId))
  if (set) return <SetChoiceForm set={set} item={item} onSave={onSave} />
  if (isFetching && !isPaused) return <FormSkeleton fields={4} />
  if (isNotFoundError(error)) {
    return (
      <EmptyState
        icon={PackageX}
        title="เซ็ตนี้ขายไม่ได้แล้ว"
        description="เปลี่ยนของไม่ได้ แต่ออเดอร์นี้ยังใช้ของและราคาเดิมได้"
      />
    )
  }
  return <ErrorState onRetry={refetch} />
}

const getDescription = ({ set }: SetChoosing) => {
  if (!set) return "เลือกของสำหรับ 1 เซ็ต จากเซ็ตล่าสุดของร้าน"
  return isFixedSet(set) ? "ตรวจของและราคาล่าสุด" : "เลือกของสำหรับ 1 เซ็ต"
}

type Props = {
  open: boolean
  choosing?: SetChoosing
  getReturnFocus: () => HTMLElement | null
  onClose: () => void
  onSave: OnSave
}

export function SetChoiceSheet({ open, choosing, getReturnFocus, onClose, onSave }: Props) {
  const save: OnSave = (set, picks) => {
    onClose()
    onSave(set, picks)
  }

  return (
    <SideSheet
      open={open}
      onClose={onClose}
      size="lg"
      title={choosing?.set?.name ?? choosing?.item?.name ?? "เซ็ต"}
      description={choosing && getDescription(choosing)}
      media={choosing?.set && <Thumbnail url={choosing.set.coverUrl} />}
      getReturnFocus={getReturnFocus}
    >
      {choosing?.set && <SetChoiceForm {...choosing} onSave={save} />}
      {choosing && !choosing.set && <LatestSetForm item={choosing.item} onSave={save} />}
    </SideSheet>
  )
}
