"use client"

import { useState } from "react"
import { useQuery } from "@tanstack/react-query"

import { Autocomplete, type AutocompleteOption } from "@/components/shared/autocomplete"
import { FormSelect } from "@/components/shared/form-select"
import { SearchInput } from "@/components/shared/search-input"
import { productCategoryQueries } from "@/features/product-category"

import { loadCategoryFilterOptions } from "./product.category-filter"
import { MAX_SEARCH_LENGTH, SALE_STATUS_FILTER } from "./product.const"

type Filters = { search: string; categoryId: string; status: string }

type Props = {
  values: Filters
  onChange: (filters: Partial<Filters>) => void
}

/** URL เก็บแค่ id จึงต้องโหลดชื่อหมวดเองเมื่อเปิดหน้าจากลิงก์หรือโหลดหน้าซ้ำ */
function CategoryFilter({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const [picked, setPicked] = useState<AutocompleteOption | null>(null)
  const isPicked = picked?.value === value
  const { data, isError } = useQuery({
    ...productCategoryQueries.detail(value),
    enabled: !!value && !isPicked,
  })

  const getSelected = (): AutocompleteOption | null => {
    if (!value) return null
    if (isPicked) return picked
    if (data) {
      return { value, label: data.parent ? `${data.parent.name} › ${data.name}` : data.name }
    }
    return { value, label: isError ? "ไม่พบหมวดหมู่นี้" : "กำลังโหลด…" }
  }

  return (
    <Autocomplete
      ariaLabel="หมวดหมู่"
      placeholder="ทุกหมวดหมู่"
      options={loadCategoryFilterOptions}
      value={getSelected()}
      onChange={(option) => {
        setPicked(option)
        onChange(option?.value ?? "")
      }}
      clearable
    />
  )
}

export function ProductFilters({ values, onChange }: Props) {
  return (
    <div className="flex flex-wrap gap-2">
      <SearchInput
        className="w-72"
        label="ค้นหาชื่อหรือรหัส SKU"
        maxLength={MAX_SEARCH_LENGTH}
        value={values.search}
        onChange={(search) => onChange({ search })}
      />
      <div className="w-64">
        <CategoryFilter
          value={values.categoryId}
          onChange={(categoryId) => onChange({ categoryId })}
        />
      </div>
      <FormSelect
        className="w-40"
        ariaLabel="สถานะขาย"
        options={SALE_STATUS_FILTER}
        value={values.status}
        onChange={(status) => onChange({ status: status ?? "" })}
      />
    </div>
  )
}
