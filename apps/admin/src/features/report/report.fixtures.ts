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

export const paymentReport: ReportType.Payments = {
  range: { startDate: "2026-12-04", endDate: "2026-12-05" },
  previousRange: { startDate: "2026-12-02", endDate: "2026-12-03", until: null },
  current: { received: "1000.50", refunded: "1200.75", net: "-200.25" },
  previous: { received: "800.50", refunded: "0.00", net: "800.50" },
  changes: {
    received: { difference: "200.00", percent: 25 },
    refunded: { difference: "1200.75", percent: null },
    net: { difference: "-1000.75", percent: -125 },
  },
  methods: [
    { method: "CASH", received: "1000.50", refunded: "0.00", net: "1000.50" },
    { method: "TRANSFER", received: "0.00", refunded: "1200.75", net: "-1200.75" },
  ],
  pending: { count: 2, amount: "350.00" },
  days: [
    { day: "2026-12-04", received: "0.00", refunded: "0.00", net: "0.00" },
    { day: "2026-12-05", received: "1000.50", refunded: "1200.75", net: "-200.25" },
  ],
}

export const productReport: ReportType.Products = {
  range: { startDate: "2026-12-04", endDate: "2026-12-05" },
  itemsTotal: "2250.00",
  rows: [
    {
      type: "CUSTOM",
      productId: null,
      setId: null,
      name: null,
      isDeleted: false,
      quantity: 1,
      amount: "1200.00",
      share: 53.3,
    },
    {
      type: "PRODUCT",
      productId: "product-1",
      setId: null,
      name: "เค้กช็อกโกแลต",
      isDeleted: false,
      quantity: 1200,
      amount: "700.50",
      share: 31.1,
    },
    {
      type: "PRODUCT",
      productId: "product-2",
      setId: null,
      name: "เค้กเก่า",
      isDeleted: true,
      quantity: 1,
      amount: "349.50",
      share: 15.5,
    },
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
