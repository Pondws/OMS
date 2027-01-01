import type { ReportType } from "./report.types"

const figures: ReportType.SalesFigures = {
  itemsTotal: "1500.60",
  discount: "100.25",
  discountedOrders: 1,
  sales: "1400.35",
  deliveryFee: "60.00",
  orders: 3,
  averageOrder: "466.78",
  newOrders: 5,
  cancelledOrders: 2,
}

export const salesReport: ReportType.Sales = {
  range: { startDate: "2026-12-04", endDate: "2026-12-05" },
  previousRange: { startDate: "2026-12-02", endDate: "2026-12-03", until: null },
  current: figures,
  previous: { ...figures, sales: "1000.35", orders: 4 },
  changes: {
    sales: { difference: "400.00", percent: 40 },
    orders: { difference: -1, percent: -25 },
    averageOrder: null,
    discount: { difference: "0.00", percent: 0 },
  },
  series: {
    unit: "day",
    points: [
      { startDate: "2026-12-04", endDate: "2026-12-04", sales: "0.00", orders: 0 },
      { startDate: "2026-12-05", endDate: "2026-12-05", sales: "1400.35", orders: 3 },
    ],
  },
  channels: [
    { channel: "LINE", orders: 2, sales: "1300.35" },
    { channel: "STORE", orders: 1, sales: "100.00" },
  ],
}

export const emptySalesReport: ReportType.Sales = {
  ...salesReport,
  current: {
    itemsTotal: "0.00",
    discount: "0.00",
    discountedOrders: 0,
    sales: "0.00",
    deliveryFee: "0.00",
    orders: 0,
    averageOrder: null,
    newOrders: 0,
    cancelledOrders: 0,
  },
  series: {
    unit: "day",
    points: salesReport.series.points.map((point) => ({ ...point, sales: "0.00", orders: 0 })),
  },
  channels: [],
}
