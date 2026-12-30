"use client"

import { useId, useState, type ReactNode } from "react"
import { keepPreviousData, useQuery } from "@tanstack/react-query"

import { Button } from "@/components/ui/button"
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxStatus,
  ComboboxTrigger,
  ComboboxValue,
  useComboboxAnchor,
} from "@/components/ui/combobox"
import { InputGroupButton } from "@/components/ui/input-group"
import { Label } from "@/components/ui/label"
import { useDebounce } from "@/hooks/use-debounce"
import { getAutocompleteEmptyText } from "@/lib/autocomplete-empty-text"
import { isSearchTooShort } from "@/lib/autocomplete-search-length"
import { hasStaleResults } from "@/lib/autocomplete-stale-results"
import { cn } from "@/lib/utils"

export type AutocompleteOption<TData = unknown> = {
  value: string
  label: string
  data?: TData
  disabled?: boolean
  description?: string
}

export type AutocompleteResult<TData = unknown> = {
  options: AutocompleteOption<TData>[]
  /** แสดงใต้รายการ เช่น บอกว่ายังมีรายการที่ไม่ได้แสดง */
  note?: string
}

type OptionsLoader<TData> = (
  search: string,
) =>
  | AutocompleteOption<TData>[]
  | AutocompleteResult<TData>
  | Promise<AutocompleteOption<TData>[] | AutocompleteResult<TData>>

type BaseProps<TData> = {
  label?: string
  /** ชื่อของช่องเมื่อไม่มี `label` ใช้ได้เฉพาะแบบเลือกค่าเดียว */
  ariaLabel?: string
  /**
   * - Array    → const options, filtered in the browser
   * - Function → API search, called with the (debounced) search text
   */
  options: AutocompleteOption<TData>[] | OptionsLoader<TData>
  exclude?: string[]
  placeholder?: string
  emptyText?: string
  loading?: boolean
  disabled?: boolean
  clearable?: boolean
  error?: boolean
  helperText?: string
  className?: string
  debounceMs?: number
  maxLength?: number
  /** ยังไม่ค้นหาจนกว่าจะพิมพ์ครบ ใช้กับ `options` ที่เป็นฟังก์ชัน */
  minSearchLength?: number
  /** ใช้แทนชื่อและคำอธิบายของแต่ละรายการ */
  renderOption?: (option: AutocompleteOption<TData>) => ReactNode
  showRetry?: boolean
}

type SingleProps<TData> = BaseProps<TData> & {
  multiple?: false
  clearOnSelect?: false
  value?: AutocompleteOption<TData> | null
  onChange?: (value: AutocompleteOption<TData> | null) => void
}

/** เลือกแล้วส่งต่อทันที ช่องจึงไม่เก็บค่าที่เลือก และคำที่พิมพ์ยังอยู่จนกว่าจะเลือก */
type ClearOnSelectProps<TData> = BaseProps<TData> & {
  multiple?: false
  clearOnSelect: true
  value?: never
  onChange: (value: AutocompleteOption<TData>) => void
  onSearchChange?: (search: string) => void
}

type MultipleProps<TData> = BaseProps<TData> & {
  multiple: true
  clearOnSelect?: false
  value?: AutocompleteOption<TData>[]
  onChange?: (value: AutocompleteOption<TData>[]) => void
}

export type AutocompleteProps<TData = unknown> =
  SingleProps<TData> | ClearOnSelectProps<TData> | MultipleProps<TData>

const isSameOption = (a: AutocompleteOption, b: AutocompleteOption) => a.value === b.value
const getLabel = (item: AutocompleteOption) => item.label
const getValue = (item: AutocompleteOption) => item.value

export function Autocomplete<TData = unknown>(props: AutocompleteProps<TData>) {
  const {
    label,
    ariaLabel,
    options,
    exclude = [],
    placeholder = "เลือกรายการ",
    emptyText = "ไม่พบรายการที่ค้นหา",
    loading = false,
    disabled = false,
    clearable = false,
    error = false,
    helperText,
    className,
    debounceMs = 300,
    maxLength,
    minSearchLength = 0,
    renderOption,
    showRetry = false,
  } = props

  const id = useId()
  const anchor = useComboboxAnchor()
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState("")
  const debouncedSearch = useDebounce(search, debounceMs)

  const isAsync = typeof options === "function"
  const isTooShort = isAsync && isSearchTooShort(search, minSearchLength)

  const query = useQuery({
    queryKey: ["autocomplete", id, debouncedSearch],
    queryFn: async (): Promise<AutocompleteResult<TData>> => {
      const result = await (options as OptionsLoader<TData>)(debouncedSearch)
      return Array.isArray(result) ? { options: result } : result
    },
    enabled: isAsync && open && !isTooShort && !isSearchTooShort(debouncedSearch, minSearchLength),
    placeholderData: keepPreviousData,
  })

  // รายการเดิมยังแสดงระหว่างค้นหา แต่เลือกไม่ได้ ไม่งั้นพิมพ์แล้วกด Enter ทันทีจะได้แถวแรกของคำค้นเก่า
  const isStale =
    isAsync && hasStaleResults({ search, debouncedSearch, isPrevious: query.isPlaceholderData })
  const canRetry = showRetry && query.isError && !query.isFetching && !isTooShort && !isStale
  const result = isTooShort || canRetry ? undefined : query.data
  const items = (isAsync ? (result?.options ?? []) : options).filter(
    (item) => !exclude.includes(item.value),
  )
  const isLoading = loading || query.isFetching || isStale

  const changeSearch = (text: string) => {
    setSearch(text)
    if (props.clearOnSelect) props.onSearchChange?.(text)
  }

  return (
    <div className="grid grid-cols-1 content-start gap-1">
      {label && <Label htmlFor={id}>{label}</Label>}

      <Combobox
        id={id}
        items={items}
        // API mode: the server already filtered → turn off client filter
        filter={isAsync ? null : undefined}
        multiple={props.multiple ?? false}
        value={props.multiple ? (props.value ?? []) : (props.value ?? null)}
        onValueChange={(next, details) => {
          // Base UI clears everything on Escape — too easy to do by accident
          if (details.reason === "escape-key") return details.cancel()

          if (props.clearOnSelect) {
            // ไม่งั้น Base UI จะเติมชื่อที่เลือกลงในช่อง
            details.cancel()
            // ลบข้อความจนหมดก็เรียกมาที่นี่ด้วยค่า null
            if (!next || Array.isArray(next)) return
            changeSearch("")
            setOpen(false)
            props.onChange(next as AutocompleteOption<TData>)
          } else if (props.multiple) {
            props.onChange?.(Array.isArray(next) ? (next as AutocompleteOption<TData>[]) : [])
          } else {
            props.onChange?.(
              Array.isArray(next) ? null : (next as AutocompleteOption<TData> | null),
            )
          }
        }}
        inputValue={props.clearOnSelect ? search : undefined}
        onInputValueChange={(text, details) => {
          // รายการปิดอยู่แล้ว Escape จึงไม่ล้างข้อความ และปล่อยให้กล่องที่ครอบช่องนี้รับไปปิดแทน
          if (details.reason === "escape-key") {
            details.cancel()
            details.allowPropagation()
            return
          }
          // Only search when the user types (not when an item fills the input)
          if (details.reason === "input-change") changeSearch(text)
        }}
        open={open}
        onOpenChange={(nextOpen, details) => {
          // กด Enter ทันทีหลังพิมพ์ยังไม่มีแถวให้เลือก ถ้าปิดรายการ ผลค้นหาที่ตามมาจะไม่แสดง
          if (props.clearOnSelect && !nextOpen && details.reason === "none") {
            details.cancel()
            // กด Tab ไปที่ปุ่มลองอีกครั้งไม่ได้ เพราะรายการปิดเมื่อออกจากช่อง
            if (canRetry) void query.refetch()
            return
          }
          setOpen(nextOpen)
          if (!nextOpen && !props.clearOnSelect) setSearch("")
        }}
        isItemEqualToValue={isSameOption}
        itemToStringLabel={getLabel}
        itemToStringValue={getValue}
        disabled={disabled}
        autoHighlight
      >
        {props.multiple ? (
          <ComboboxChips ref={anchor} className={cn(disabled && "bg-muted", className)}>
            <ComboboxValue>
              {(selected: AutocompleteOption<TData>[]) => (
                <>
                  {selected.map((item) => (
                    <ComboboxChip key={item.value} showRemove={!disabled}>
                      {item.label}
                    </ComboboxChip>
                  ))}
                  <ComboboxChipsInput
                    placeholder={selected.length ? undefined : placeholder}
                    maxLength={maxLength}
                  />
                </>
              )}
            </ComboboxValue>
            <InputGroupButton
              size="icon-xs"
              variant="ghost"
              render={<ComboboxTrigger />}
              data-slot="input-group-button"
              aria-label="เปิดรายการ"
              className="group-has-data-[slot=combobox-clear]/input-group:hidden data-pressed:bg-transparent"
              disabled={disabled}
            />
          </ComboboxChips>
        ) : (
          <div ref={anchor}>
            <ComboboxInput
              aria-label={ariaLabel}
              placeholder={placeholder}
              maxLength={maxLength}
              className="w-full"
              disabled={disabled}
              showClear={clearable}
              aria-invalid={error || undefined}
            />
          </div>
        )}

        <ComboboxContent anchor={anchor}>
          <ComboboxEmpty>
            {getAutocompleteEmptyText({
              isLoading,
              isError: query.isError,
              emptyText,
              minSearchLength: isTooShort ? minSearchLength : undefined,
            })}
          </ComboboxEmpty>
          {canRetry && (
            <div className="flex justify-center pb-2">
              <Button
                variant="outline"
                size="sm"
                // ปุ่มหายไประหว่างโหลด โฟกัสจึงต้องอยู่ที่ช่องค้นหา ไม่งั้นรายการจะปิด
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => void query.refetch()}
              >
                ลองอีกครั้ง
              </Button>
            </div>
          )}

          <ComboboxList aria-label={label ?? ariaLabel}>
            {(item: AutocompleteOption<TData>) => (
              <ComboboxItem key={item.value} value={item} disabled={item.disabled || isStale}>
                {renderOption ? (
                  renderOption(item)
                ) : (
                  <div>
                    <div>{item.label}</div>
                    {item.description && (
                      <div className="text-xs text-muted-foreground">{item.description}</div>
                    )}
                  </div>
                )}
              </ComboboxItem>
            )}
          </ComboboxList>
          <ComboboxStatus>{!isStale && items.length > 0 ? result?.note : null}</ComboboxStatus>
        </ComboboxContent>
      </Combobox>

      {helperText && (
        <p className={error ? "text-sm text-destructive" : "text-sm text-muted-foreground"}>
          {helperText}
        </p>
      )}
    </div>
  )
}
