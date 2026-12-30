"use client"

import { FormSelect } from "@/components/shared/form-select"
import { SearchInput } from "@/components/shared/search-input"

import { MAX_SEARCH_LENGTH, ROLE_FILTER, STATUS_FILTER } from "./staff.const"

type Filters = { search: string; role: string; status: string }

type Props = {
  values: Filters
  onChange: (filters: Partial<Filters>) => void
}

export function StaffFilters({ values, onChange }: Props) {
  return (
    <div className="flex flex-wrap gap-2">
      <SearchInput
        className="w-72"
        label="ค้นหาชื่อหรืออีเมล"
        maxLength={MAX_SEARCH_LENGTH}
        value={values.search}
        onChange={(search) => onChange({ search })}
      />
      <FormSelect
        className="w-40"
        ariaLabel="ตำแหน่ง"
        options={ROLE_FILTER}
        value={values.role}
        onChange={(role) => onChange({ role: role ?? "" })}
      />
      <FormSelect
        className="w-40"
        ariaLabel="สถานะ"
        options={STATUS_FILTER}
        value={values.status}
        onChange={(status) => onChange({ status: status ?? "" })}
      />
    </div>
  )
}
