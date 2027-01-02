import { afterEach, describe, expect, it, vi } from "vitest"

import { apiClient } from "@/lib/api-client"

import { cookieSet } from "./order-form.fixtures"
import { orderApi } from "./order.api"
import type { OrderType } from "./order.types"

const item = {
  id: "a",
  number: 1042,
  status: "PENDING",
  customerName: null,
  fulfillment: "PICKUP",
  dueAt: "2026-12-20T09:00:00.000Z",
  createdAt: "2026-12-18T09:00:00.000Z",
  total: "1430.00",
  paymentStatus: "PARTIAL",
  amountToReturn: "0.00",
  firstItem: { name: "เค้กวันเกิด", variantLabel: null, quantity: 1 },
  itemCount: 2,
}
const activity = {
  id: "n",
  type: "NOTE",
  fromStatus: null,
  toStatus: null,
  note: "ลูกค้าโทรมา",
  createdAt: "2026-12-18T09:00:00.000Z",
  createdBy: { id: "u", name: "สมศรี" },
  payment: null,
}
const payment = {
  id: "p",
  kind: "RECEIPT",
  method: "TRANSFER",
  status: "PENDING",
  amount: "715.00",
  reason: null,
  createdAt: "2026-12-18T09:00:00.000Z",
  createdBy: null,
  checkedAt: null,
  checkedBy: null,
  slip: { url: null, smallUrl: null },
  actions: ["CONFIRM", "REJECT"],
}
const detail = {
  id: "a",
  number: 1042,
  status: "PENDING",
  channel: "LINE",
  fulfillment: "DELIVERY",
  dueAt: "2026-12-20T09:00:00.000Z",
  createdAt: "2026-12-18T09:00:00.000Z",
  updatedAt: "2026-12-18T09:00:00.000Z",
  customer: { id: "c", allergies: "ถั่ว", isDeleted: false },
  customerName: "สมใจ",
  customerPhone: "0812345678",
  recipientName: "สมใจ",
  recipientPhone: "0812345678",
  address: "1 ถนนสุขุมวิท",
  postalCode: null,
  allergyNote: null,
  instructions: null,
  money: {
    itemsTotal: "1470.00",
    discount: "100.00",
    discountReason: "ลูกค้าประจำ",
    deliveryFee: "60.00",
    total: "1430.00",
    paymentStatus: "PARTIAL",
    netReceived: "715.00",
    depositRequired: "715.00",
    depositMissing: "0.00",
    outstanding: "715.00",
    amountToReturn: "0.00",
    pendingAmount: "715.00",
    receivable: "0.00",
    depositShortfall: "0.00",
    actions: ["REFUND"],
  },
  payments: [payment],
  items: [
    {
      id: "i",
      type: "CUSTOM",
      skuId: null,
      setId: null,
      components: [],
      name: "เค้กวันเกิด",
      variantLabel: null,
      skuCode: null,
      details: null,
      cakeMessage: "สุขสันต์วันเกิด",
      unitPrice: "1470.00",
      quantity: 1,
      sale: null,
      lineTotal: "1470.00",
      images: [{ path: "references/a.webp", url: null, smallUrl: null }],
    },
  ],
  activities: [activity],
  editing: { isAllowed: false, blocker: "เริ่มผลิตแล้ว" },
  rescheduling: { isAllowed: true, blocker: null },
  personalData: null,
  statusSteps: [
    {
      to: "CANCELLED",
      kind: "CANCEL",
      isPrimary: false,
      isAllowed: false,
      blockers: ["ต้องให้ผู้จัดการหรือแอดมินทำ"],
      notices: [],
      needs: ["REASON", "STOCK_CHOICE"],
      amountToReturn: "715.00",
    },
  ],
}
const counts = {
  all: 3,
  pending: 1,
  dueToday: 0,
  outstanding: 1,
  toReturn: 1,
  inProduction: 0,
  completed: 2,
  confirmed: 1,
  ready: 1,
  overdue: 1,
  outstandingAmount: "360.00",
  toReturnAmount: "30.00",
}

const respond = (data: unknown) => vi.spyOn(apiClient, "get").mockResolvedValue({ data })

afterEach(() => vi.restoreAllMocks())

describe("orderApi", () => {
  it("รายการส่งตัวกรองไปกับคำขอ", async () => {
    const body = { data: [item], meta: { total: 1, totalPages: 1 } }
    const get = respond(body)
    const params = { page: 1, limit: 10, view: "pending" as const }

    await expect(orderApi.getAll(params)).resolves.toStrictEqual(body)
    expect(get).toHaveBeenCalledWith("/orders", { params })
  })

  it.each([
    ["ยอดรวมเป็นตัวเลข", { total: 1430 }],
    ["ยอดที่ต้องคืนเป็นตัวเลข", { amountToReturn: 30 }],
    ["สถานะที่ไม่รู้จัก", { status: "DONE" }],
    ["สถานะเงินที่ไม่รู้จัก", { paymentStatus: "CONFIRMED" }],
  ])("รายการรูปแบบผิด (%s) เป็น error", async (_label, override) => {
    respond({ data: [{ ...item, ...override }], meta: { total: 1, totalPages: 1 } })
    await expect(orderApi.getAll({})).rejects.toThrow()
  })

  it("จำนวนของทุกมุมมองต้องครบ", async () => {
    const get = respond({ data: counts })
    await expect(orderApi.getCounts()).resolves.toStrictEqual(counts)
    expect(get).toHaveBeenCalledWith("/orders/counts")

    respond({ data: { ...counts, completed: undefined } })
    await expect(orderApi.getCounts()).rejects.toThrow()

    respond({ data: { ...counts, toReturn: undefined } })
    await expect(orderApi.getCounts()).rejects.toThrow()

    respond({ data: { ...counts, overdue: undefined } })
    await expect(orderApi.getCounts()).rejects.toThrow()

    respond({ data: { ...counts, outstandingAmount: 360 } })
    await expect(orderApi.getCounts()).rejects.toThrow()
  })

  it("รายละเอียดรับรูปที่ไม่มีลิงก์ และลูกค้าหน้าร้านที่ไม่มีข้อมูล", async () => {
    respond({ data: detail })
    await expect(orderApi.getById("a")).resolves.toStrictEqual(detail)

    const walkIn = { ...detail, customer: null, customerName: null, customerPhone: null }
    respond({ data: walkIn })
    await expect(orderApi.getById("a")).resolves.toStrictEqual(walkIn)
  })

  it("รายละเอียดรับรายการเซ็ต และถ้าไม่บอกของที่เลือกเป็น error", async () => {
    const set = {
      ...detail.items[0],
      type: "SET",
      setId: "s",
      components: [
        {
          skuId: "k",
          available: 4,
          groupName: null,
          name: "เค้ก",
          variantLabel: null,
          quantity: 1,
          extraPrice: "0.00",
        },
      ],
    }
    const spy = vi.spyOn(apiClient, "get")
    spy.mockResolvedValue({ data: { data: { ...detail, items: [set] } } })
    await expect(orderApi.getById("a")).resolves.toMatchObject({ items: [set] })

    spy.mockResolvedValue({
      data: { data: { ...detail, items: [{ ...set, components: undefined }] } },
    })
    await expect(orderApi.getById("a")).rejects.toThrow()
  })

  it("รายละเอียดที่ไม่มีข้อมูลการแพ้เป็น error ไม่ใช่แสดงว่าไม่แพ้", async () => {
    respond({ data: { ...detail, customer: { id: "c", isDeleted: false } } })
    await expect(orderApi.getById("a")).rejects.toThrow()

    respond({ data: { ...detail, allergyNote: undefined } })
    await expect(orderApi.getById("a")).rejects.toThrow()
  })

  it("รายการเงินหรือสิ่งที่ทำได้หายไปเป็น error ไม่ใช่แสดงว่าไม่มีเงิน", async () => {
    respond({ data: { ...detail, payments: undefined } })
    await expect(orderApi.getById("a")).rejects.toThrow()

    respond({ data: { ...detail, money: { ...detail.money, actions: undefined } } })
    await expect(orderApi.getById("a")).rejects.toThrow()
  })

  it("ขั้นที่ทำได้หายไปหรือไม่บอกเหตุผลที่ทำไม่ได้ เป็น error", async () => {
    respond({ data: { ...detail, statusSteps: undefined } })
    await expect(orderApi.getById("a")).rejects.toThrow()

    respond({
      data: { ...detail, statusSteps: [{ ...detail.statusSteps[0], blockers: undefined }] },
    })
    await expect(orderApi.getById("a")).rejects.toThrow()
  })

  it("ไม่บอกว่าแก้ได้หรือไม่เป็น error ส่วนออเดอร์ที่จบแล้วเป็น null", async () => {
    respond({ data: { ...detail, editing: null } })
    await expect(orderApi.getById("a")).resolves.toMatchObject({ editing: null })
    respond({ data: { ...detail, editing: undefined } })
    await expect(orderApi.getById("a")).rejects.toThrow()
  })

  it("ไม่บอกว่าเลื่อนนัดได้หรือไม่เป็น error ส่วนออเดอร์ที่จบแล้วเป็น null", async () => {
    respond({ data: { ...detail, rescheduling: null } })
    await expect(orderApi.getById("a")).resolves.toMatchObject({ rescheduling: null })
    respond({ data: { ...detail, rescheduling: undefined } })
    await expect(orderApi.getById("a")).rejects.toThrow()
  })

  it("ไม่บอกว่ามีข้อมูลให้ล้างหรือไม่เป็น error", async () => {
    const erasable = { ...detail, customer: null, personalData: { canErase: false } }
    respond({ data: erasable })
    await expect(orderApi.getById("a")).resolves.toStrictEqual(erasable)
    respond({ data: { ...detail, personalData: undefined } })
    await expect(orderApi.getById("a")).rejects.toThrow()
  })

  it("ล้างข้อมูลส่วนตัวบอก API ว่าเห็นยอดเงินค้างแล้วหรือไม่", async () => {
    const remove = vi.spyOn(apiClient, "delete").mockResolvedValue({ data: "" })
    await orderApi.erasePersonalData("a", { isOpenMoneyShown: true })
    expect(remove).toHaveBeenCalledWith("/orders/a/personal-data", {
      data: { isOpenMoneyShown: true },
    })
  })

  it("แก้ออเดอร์ส่งเนื้อหาทั้งหมด และคืนเวอร์ชันใหม่", async () => {
    const saved = { id: "a", status: "PENDING", updatedAt: "2026-12-18T09:00:00.000Z" }
    const put = vi.spyOn(apiClient, "put").mockResolvedValue({ data: { data: saved } })
    const body = {} as OrderType.UpdateBody
    await expect(orderApi.update("a", body)).resolves.toStrictEqual(saved)
    expect(put).toHaveBeenCalledWith("/orders/a", body)
  })

  it("เปลี่ยนสถานะส่งเนื้อหาทั้งหมด และคืนสถานะตอนนี้ของออเดอร์", async () => {
    const saved = { id: "a", status: "CONFIRMED", updatedAt: "2026-12-18T09:00:00.000Z" }
    const post = vi.spyOn(apiClient, "post").mockResolvedValue({ data: { data: saved } })
    const body = { from: "PENDING", to: "CONFIRMED", updatedAt: detail.updatedAt } as const
    await expect(orderApi.changeStatus("a", body)).resolves.toStrictEqual(saved)
    expect(post).toHaveBeenCalledWith("/orders/a/status", body)
  })

  it("เลื่อนนัดส่งเนื้อหาทั้งหมด และคืนนัดตอนนี้ของออเดอร์", async () => {
    const saved = {
      id: "a",
      status: "READY",
      dueAt: "2026-12-23T04:00:00.000Z",
      updatedAt: "2026-12-18T09:00:00.000Z",
    }
    const post = vi.spyOn(apiClient, "post").mockResolvedValue({ data: { data: saved } })
    const body = { updatedAt: detail.updatedAt, dueAt: "2026-12-23T11:00:00+07:00", reason: "ก" }
    await expect(orderApi.reschedule("a", body)).resolves.toStrictEqual(saved)
    expect(post).toHaveBeenCalledWith("/orders/a/reschedule", body)
  })

  it("เพิ่มบันทึกคืนรายการประวัติใหม่", async () => {
    const post = vi.spyOn(apiClient, "post").mockResolvedValue({ data: { data: activity } })
    const body = { requestId: "r", note: "ลูกค้าโทรมา", customerId: null }
    await expect(orderApi.addNote("a", body)).resolves.toStrictEqual(activity)
    expect(post).toHaveBeenCalledWith("/orders/a/notes", body)
  })

  it.each([
    [201, true],
    [200, false],
  ])("สร้างออเดอร์ตอบ %i บอกได้ว่าเป็นออเดอร์ใหม่หรือออเดอร์เดิมจากการส่งซ้ำ", async (status, isNew) => {
    const order = { id: "a", number: 1049 }
    vi.spyOn(apiClient, "post").mockResolvedValue({ status, data: { data: order } })
    await expect(orderApi.create({} as OrderType.CreateBody)).resolves.toEqual({ ...order, isNew })
  })

  it("สินค้าที่ขายได้ต้องมียอดจอง ไม่งั้นเตือนสต็อกผิด", async () => {
    const sku = {
      id: "s",
      sku: "CK-01",
      productName: "เค้ก",
      variantLabel: null,
      coverUrl: null,
      price: "450.00",
      stock: 5,
      reserved: 2,
    }
    const get = respond({ data: [sku] })
    await expect(orderApi.getSellableSkus({ search: "เค้ก", limit: 20 })).resolves.toEqual([sku])
    expect(get).toHaveBeenCalledWith("/orders/sellable-skus", {
      params: { search: "เค้ก", limit: 20 },
    })

    respond({ data: [{ ...sku, reserved: undefined }] })
    await expect(orderApi.getSellableSkus({})).rejects.toThrow()
  })

  it("เซ็ตที่ขายได้มาพร้อมเวอร์ชันและตัวเลือก ขาดเวอร์ชันเป็น error", async () => {
    const set = cookieSet()
    const get = respond({ data: [set] })
    await expect(orderApi.getSellableSets({ search: "ปี", limit: 20 })).resolves.toEqual([set])
    expect(get).toHaveBeenCalledWith("/orders/sellable-sets", {
      params: { search: "ปี", limit: 20 },
    })

    respond({ data: [{ ...set, updatedAt: undefined }] })
    await expect(orderApi.getSellableSets({})).rejects.toThrow()
  })

  it("เซ็ตล่าสุดตัวเดียวใช้รูปแบบเดียวกับรายการ", async () => {
    const get = respond({ data: cookieSet() })
    await expect(orderApi.getSellableSet("set-1")).resolves.toEqual(cookieSet())
    expect(get).toHaveBeenCalledWith("/orders/sellable-sets/set-1")
  })

  it("อัปโหลดรูปตัวอย่างไปที่เก็บส่วนตัว", async () => {
    const image = { url: "https://signed", path: "references/a.webp" }
    const post = vi.spyOn(apiClient, "post").mockResolvedValue({ data: { data: [image] } })
    await expect(orderApi.uploadReferences([new File(["x"], "a.png")])).resolves.toEqual([image])

    const [path, form] = post.mock.calls[0] as [string, FormData]
    expect(path).toBe("/order-files")
    expect(form.get("folder")).toBe("references")
    expect(form.getAll("images")).toHaveLength(1)
  })
})
