type BaseParams = { page: number; limit: number }

// ต้องตรงกับ list-query.ts ของ API
const MAX_PAGE = 1_000_000
const MAX_LIMIT = 100

const parsePositiveInt = (value: unknown, max: number, fallback: number) => {
  const number = Number(value)
  return Number.isInteger(number) && number >= 1 && number <= max ? number : fallback
}

export function parseListParams<TParams extends BaseParams>(
  defaultValues: TParams,
  queryValues: Record<string, unknown>,
): TParams {
  const merged = { ...defaultValues, ...queryValues }

  return {
    ...merged,
    page: parsePositiveInt(merged.page, MAX_PAGE, defaultValues.page),
    limit: parsePositiveInt(merged.limit, MAX_LIMIT, defaultValues.limit),
  }
}
