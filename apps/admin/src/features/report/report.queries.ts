import { queryOptions } from "@tanstack/react-query"

import { reportApi } from "./report.api"
import type { ReportType } from "./report.types"

export const reportQueries = {
  sales: (range: ReportType.Range) =>
    queryOptions({
      queryKey: ["report", "sales", range] as const,
      queryFn: () => reportApi.getSales(range),
    }),

  payments: (range: ReportType.Range) =>
    queryOptions({
      queryKey: ["report", "payments", range] as const,
      queryFn: () => reportApi.getPayments(range),
    }),

  products: (range: ReportType.Range) =>
    queryOptions({
      queryKey: ["report", "products", range] as const,
      queryFn: () => reportApi.getProducts(range),
    }),
}
