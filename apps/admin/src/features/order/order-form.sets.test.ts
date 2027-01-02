import { describe, expect, it } from "vitest"

import {
  cookieSet,
  customItem,
  orderDetail,
  savedSetLine,
  savedSetOf,
  sellableSku,
  setItem,
  skuItem,
  validValues,
} from "./order-form.fixtures"
import {
  addSku,
  applyRefusals,
  getShortages,
  restoreItem,
  restoreSavedSet,
  saveSet,
} from "./order-form.items"
import { buildOrderPayload, buildUpdatePayload } from "./order-form.payload"
import { getEditValues, getSavedOrder } from "./order-form.saved"
import { getStepIssues } from "./order-form.schema"
import {
  canSell,
  chooseSet,
  getCarriedPicks,
  getChoicePrice,
  getDefaultPicks,
  getGroupIssue,
  getMaxPick,
  getPriceChangeText,
  getSetPrice,
  getUsableSet,
  isFixedSet,
  toSetItem,
  type SetPicks,
} from "./order-form.sets"
import { getOrderSummary } from "./order-form.summary"
import type { OrderFormItem, SavedSetItem, SetItem } from "./order-form.values"
import type { OrderType } from "./order.types"

const EXAMPLE: SetPicks = { drink: { cocoa: 1 }, cookie: { butter: 4, nut: 2 } }

const withOption = (skuId: string, change: Partial<OrderType.SetOption>) => {
  const set = cookieSet()
  return {
    ...set,
    groups: set.groups.map((group) => ({
      ...group,
      options: group.options.map((option) =>
        option.skuId === skuId ? { ...option, ...change } : option,
      ),
    })),
  }
}
const issuesOf = (set: OrderType.SellableSet, picks: SetPicks) =>
  set.groups.map((group) => getGroupIssue(group, picks))

describe("เปิดแผงเลือกของ", () => {
  it("ใส่ตัวเริ่มต้นไว้ กลุ่มที่ไม่มีตัวเริ่มต้นยังต้องเลือกครบทุกชิ้น", () => {
    const set = cookieSet()
    expect(getDefaultPicks(set)).toEqual({ drink: { tea: 1 }, cookie: {} })
    expect(issuesOf(set, getDefaultPicks(set))).toEqual([null, null, "คุกกี้ เหลืออีก 6 ชิ้น"])
  })

  it("ตัวเริ่มต้นที่ปิดขายไม่ถูกใส่ ส่วนที่ของหมดยังใส่ให้", () => {
    const closed = withOption("tea", { isSellable: false })
    expect(issuesOf(closed, getDefaultPicks(closed))[1]).toBe("เครื่องดื่ม เหลืออีก 1 ชิ้น")
    const empty = withOption("tea", { stock: 0 })
    expect(getDefaultPicks(empty).drink).toEqual({ tea: 1 })
  })

  it("มีแต่ของตายตัวไม่ต้องเปิดแผง แต่กลุ่มที่เหลือตัวเลือกเดียวเพราะตัวอื่นถูกลบยังต้องเลือก", () => {
    const set = cookieSet()
    expect(isFixedSet({ ...set, groups: set.groups.slice(0, 1) })).toBe(true)
    const drink = { ...set.groups[1], options: set.groups[1].options.slice(0, 1) }
    expect(isFixedSet({ ...set, groups: [set.groups[0], drink] })).toBe(false)
  })
})

describe("ตรวจของที่เลือก", () => {
  const cookie = (change: Partial<OrderType.SetGroup> = {}) => ({
    ...cookieSet().groups[2],
    ...change,
  })

  it("บอกจำนวนที่ขาด เกิน หรือซ้ำเกิน ครบพอดีจึงผ่าน", () => {
    const issue = (picks: Record<string, number>, change?: Partial<OrderType.SetGroup>) =>
      getGroupIssue(cookie(change), { cookie: picks })
    expect(issue({ butter: 4 })).toBe("คุกกี้ เหลืออีก 2 ชิ้น")
    expect(issue({ butter: 4, nut: 3 })).toBe("คุกกี้ เกินมา 1 ชิ้น")
    expect(issue({ butter: 4, nut: 2 })).toBeNull()
    expect(issue({ butter: 4, nut: 2 }, { maxPerOption: 3 })).toBe("คุกกี้ เลือกแบบเดิมได้ไม่เกิน 3 ชิ้น")
  })

  it("เพิ่มได้ไม่เกินที่ต้องเลือกและที่ซ้ำได้", () => {
    const picks = { cookie: { butter: 4, nut: 1 } }
    expect(getMaxPick(cookie(), picks, "butter")).toBe(5)
    expect(getMaxPick(cookie(), picks, "choc")).toBe(1)
    expect(getMaxPick(cookie({ maxPerOption: 4 }), picks, "butter")).toBe(4)
    expect(getMaxPick(cookie(), { cookie: { butter: 6 } }, "choc")).toBe(0)
  })
})

it("ราคาระหว่างเลือกเท่ากับที่ API คิดในตัวอย่างของแผน และคิดเป็นสตางค์", () => {
  expect(getSetPrice(cookieSet(), EXAMPLE)).toBe("625.00")
  expect(getSetPrice(cookieSet(), {})).toBe("590.00")
  const cents = withOption("nut", { extraPrice: "0.10" })
  expect(getSetPrice(cents, { cookie: { nut: 3 } })).toBe("590.30")
  const item = setItem(EXAMPLE, { quantity: "2" })
  expect(getOrderSummary(validValues({ items: [item] })).itemsTotal).toBe("1250.00")
})

it("รายการมีของตายตัวและของที่เลือกเรียงตามเซ็ต ไม่ใช่ตามที่กด", () => {
  const item = toSetItem(cookieSet(), { cookie: { nut: 2, butter: 4, choc: 0 }, drink: { tea: 1 } })
  expect(
    item.components.map(({ groupName, name, quantity }) => [groupName, name, quantity]),
  ).toEqual([
    [null, "เค้กวานิลลา", 1],
    ["เครื่องดื่ม", "ชา", 1],
    ["คุกกี้", "เนย", 4],
    ["คุกกี้", "แมคาเดเมีย", 2],
  ])
})

describe("เพิ่มลงออเดอร์", () => {
  const add = (items: OrderFormItem[], picks: SetPicks) => saveSet(items, setItem(picks))
  const quantities = (items: OrderFormItem[]) => items.map(({ quantity }) => quantity)

  it("เลือกเหมือนกันทุกชิ้นเพิ่มจำนวนในรายการเดิม ต่างกันแยกรายการ", () => {
    const other: SetPicks = { ...EXAMPLE, cookie: { butter: 3, nut: 3 } }
    let items = add([skuItem()], EXAMPLE)
    items = add(items, other)
    items = add(items, { cookie: { nut: 2, butter: 4 }, drink: { cocoa: 1 } })
    expect(quantities(items)).toEqual(["2", "2", "1"])
  })

  it("เซ็ตคนละเวอร์ชันราคาอาจไม่เท่ากัน จึงไม่รวมกัน", () => {
    const latest = toSetItem({ ...cookieSet(), updatedAt: "2026-03-02T00:00:00.000Z" }, EXAMPLE)
    expect(saveSet([setItem(EXAMPLE)], latest)).toHaveLength(2)
  })

  it("ไม่รวมกับเซ็ตที่บันทึกแล้ว", () => {
    const { items } = getEditValues(orderDetail({ items: [savedSetLine()] }))
    expect(add(items, EXAMPLE)).toHaveLength(2)
  })

  it("แก้ของที่เลือก จำนวนและลำดับคงเดิม แก้จนเหมือนอีกรายการจึงรวมกัน", () => {
    const first = setItem(EXAMPLE, { key: "a", quantity: "2" })
    const second = setItem({ ...EXAMPLE, drink: { tea: 1 } }, { key: "b", quantity: "3" })
    const coffee = { ...setItem({ ...EXAMPLE, drink: { coffee: 1 } }), key: "a", quantity: "2" }
    expect(saveSet([first, second], coffee)).toEqual([coffee, second])

    const same = { ...setItem(EXAMPLE), key: "b", quantity: "3" }
    expect(saveSet([first, second], same)).toEqual([{ ...first, quantity: "5" }])
  })

  it("ลบแล้วเลิกทำได้รายการเดิม เพิ่มกลับเองแล้วไม่ซ้ำ", () => {
    const removed = setItem(EXAMPLE, { quantity: "2" })
    expect(restoreItem([skuItem()], removed, 0)).toEqual([removed, skuItem()])
    const readded = add([skuItem()], EXAMPLE)
    expect(restoreItem(readded, removed, 0)).toEqual(readded)
  })
})

describe("ส่งไป API", () => {
  it("ส่งแค่เวอร์ชันของเซ็ตและของที่เลือก ไม่ส่งราคาหรือของตายตัว", () => {
    const values = validValues({ items: [setItem(EXAMPLE, { quantity: "2" })] })
    expect(buildOrderPayload(values, { requestId: "r", address: null }).items).toEqual([
      {
        type: "SET",
        setId: "set-1",
        setUpdatedAt: "2026-03-01T00:00:00.000Z",
        quantity: 2,
        choices: [
          { groupId: "drink", options: [{ skuId: "cocoa", quantity: 1 }] },
          {
            groupId: "cookie",
            options: [
              { skuId: "butter", quantity: 4 },
              { skuId: "nut", quantity: 2 },
            ],
          },
        ],
      },
    ])
  })

  it("เปิดออเดอร์ที่มีเซ็ตแล้วบันทึก เซ็ตเดิมถูกส่งกลับครบทุกรายการ ไม่หายไป", () => {
    const order = orderDetail({
      items: [savedSetLine(), ...orderDetail().items, savedSetLine({ id: "line-2", quantity: 1 })],
    })
    const values = getEditValues(order)
    const items = [...values.items, setItem(EXAMPLE)]
    const body = buildUpdatePayload(
      { ...values, items },
      { saved: getSavedOrder(order), address: null },
    )
    expect(body.items).toMatchObject([
      { type: "SAVED_SET", id: "line-1", quantity: 2 },
      { type: "SAVED_SKU", id: "item-1" },
      { type: "CUSTOM", id: "item-2" },
      { type: "SAVED_SET", id: "line-2", quantity: 1 },
      { type: "SET", setId: "set-1" },
    ])
    expect(getOrderSummary(values).lineTotals[0]).toBe("1250.00")
  })
})

describe("ตรวจก่อนส่ง", () => {
  const issues = (items: OrderFormItem[]) =>
    getStepIssues("items", validValues({ items }), 0).map(({ path }) => path)

  it("เซ็ตที่ API ไม่รับต้องแก้ก่อน", () => {
    const refusal = { reason: "SET_CHANGED", currentSet: null } as const
    expect(issues([setItem(EXAMPLE)])).toEqual([])
    expect(issues([setItem(EXAMPLE, { refusal })])).toEqual(["items.0.refusal"])
  })

  it("เซ็ตเดิมที่ขายไม่ได้แล้วเก็บหรือลดได้ แต่เพิ่มไม่ได้", () => {
    const sale = { available: 9, maxQuantity: 2, canChange: false }
    const [line] = getEditValues(orderDetail({ items: [savedSetLine({ sale })] })).items
    expect(issues([{ ...line, quantity: "1" }])).toEqual([])
    expect(issues([{ ...line, quantity: "3" }])).toEqual(["items.0.quantity"])
  })

  it("SKU ไม่ซ้ำกันได้ 50 นับของที่เลือกในเซ็ตด้วย", () => {
    const skus = Array.from({ length: 46 }, (_, index) =>
      skuItem({ key: `${index}`, skuId: `s-${index}` }),
    )
    expect(issues([...skus, setItem(EXAMPLE)])).toEqual([])
    expect(
      issues([...skus, setItem({ ...EXAMPLE, cookie: { butter: 3, nut: 2, choc: 1 } })]),
    ).toEqual(["items"])
  })
})

describe("API ไม่รับเซ็ต", () => {
  const refuse = (
    refused: Extract<OrderType.RefusedItem, { setId: string }>,
    item: OrderFormItem = setItem(EXAMPLE),
  ) => applyRefusals([item], [refused])[0] as SetItem
  /** การแก้เซ็ตสร้างกลุ่มใหม่ id จึงเปลี่ยน */
  const latest = (change: (set: OrderType.SellableSet) => OrderType.SellableSet = (set) => set) => {
    const set = cookieSet()
    const groups = set.groups.map((group) => ({ ...group, id: `new-${group.id}` }))
    return change({ ...set, price: "650.00", updatedAt: "2026-03-09T00:00:00.000Z", groups })
  }
  const carry = (set: OrderType.SellableSet) => getCarriedPicks(set, setItem(EXAMPLE).components)

  it("เซ็ตถูกแก้ เก็บเซ็ตล่าสุดไว้ให้ใช้ และของที่เลือกยังอยู่แม้ id ของกลุ่มเปลี่ยน", () => {
    const currentSet = latest()
    const item = refuse({ index: 0, setId: "set-1", reason: "SET_CHANGED", currentSet })
    expect(item.unitPrice).toBe("625.00")
    expect(getUsableSet(item)).toEqual(currentSet)
    expect(carry(currentSet)).toEqual({
      "new-drink": { cocoa: 1 },
      "new-cookie": { butter: 4, nut: 2 },
    })
    expect(toSetItem(currentSet, carry(currentSet)).unitPrice).toBe("685.00")
  })

  it("ตัวที่หายไป ปิดขาย หรือกลุ่มที่เปลี่ยนชื่อ ถูกเว้นไว้ให้เลือกใหม่", () => {
    const set = latest((current) => ({
      ...current,
      groups: [
        current.groups[0],
        { ...current.groups[1], name: "น้ำ" },
        {
          ...current.groups[2],
          options: current.groups[2].options.map((option) => ({
            ...option,
            isSellable: option.skuId !== "nut",
          })),
        },
      ],
    }))
    expect(carry(set)).toEqual({ "new-drink": {}, "new-cookie": { butter: 4 } })
  })

  it("ต้องเลือกน้อยลง ไม่ตัดของที่เลือกออกเองเงียบ ๆ แต่เหลือเลือกชิ้นเดียวให้เลือกใหม่", () => {
    const pick = (pickCount: number) =>
      latest((set) => ({
        ...set,
        groups: [set.groups[0], set.groups[1], { ...set.groups[2], pickCount }],
      }))
    expect(carry(pick(5))["new-cookie"]).toEqual({ butter: 4, nut: 2 })
    expect(carry(pick(1))["new-cookie"]).toEqual({})
  })

  it("เซ็ตขายไม่ได้แล้ว ต้องลบออกอย่างเดียว", () => {
    const item = refuse({ index: 0, setId: "set-1", reason: "SET_CHANGED", currentSet: null })
    expect(getUsableSet(item)).toBeNull()
  })

  it("ตัวที่เลือกปิดขาย กดไม่ได้ในแผง และถ้าเป็นของตายตัวเซ็ตขายไม่ได้", () => {
    const closed = (skuId: string) =>
      refuse({ index: 0, setId: "set-1", reason: "OPTION_UNAVAILABLE", skuIds: [skuId] })
    const usable = getUsableSet(closed("nut"))!
    expect(getCarriedPicks(usable, closed("nut").components).cookie).toEqual({ butter: 4 })
    expect(getUsableSet(closed("cake"))).toBeNull()
  })

  it("รายการที่ไม่ได้ถูกปฏิเสธไม่เปลี่ยน และเซ็ตเดิมที่เพิ่มไม่ได้ถูกจำกัดจำนวน", () => {
    const refused = { setId: "set-1", reason: "SET_CHANGED", currentSet: null } as const
    const items = [setItem(EXAMPLE), skuItem()]
    expect(applyRefusals(items, [{ index: 1, ...refused }])).toEqual(items)
    const [line] = getEditValues(orderDetail({ items: [savedSetLine()] })).items
    expect(refuse({ index: 0, ...refused }, { ...line, quantity: "5" })).toMatchObject({
      quantity: "5",
      saved: { maxQuantity: 2 },
    })
  })

  it("จำกัดการซ้ำ ขายได้เมื่อตัวเลือกที่เหลือพอให้เลือกครบ", () => {
    const limited = (maxPerOption: number | null, closed: string[]) => {
      const set = cookieSet()
      const cookie = set.groups[2]
      const options = cookie.options.map((option) => ({
        ...option,
        isSellable: !closed.includes(option.skuId),
      }))
      return canSell({ ...set, groups: [{ ...cookie, maxPerOption, options }] })
    }
    expect(limited(3, ["nut"])).toBe(true)
    expect(limited(2, ["nut"])).toBe(false)
    expect(limited(null, ["nut", "choc"])).toBe(true)
  })
})

describe("เปลี่ยนของในเซ็ตที่บันทึกแล้ว", () => {
  const order = () =>
    orderDetail({ items: [savedSetOf(EXAMPLE), savedSetOf(EXAMPLE, { id: "line-2" })] })
  const savedLine = () => getEditValues(order()).items[0] as SavedSetItem
  const LESS_BUTTER: SetPicks = { drink: { cocoa: 1 }, cookie: { butter: 3, nut: 2, choc: 1 } }
  /** ร้านแก้เซ็ตแล้ว กลุ่มจึงถูกสร้างใหม่ทั้งหมด */
  const latestSet = (
    change: (groups: OrderType.SetGroup[]) => OrderType.SetGroup[] = (groups) => groups,
  ): OrderType.SellableSet => ({
    ...cookieSet(),
    price: "650.00",
    updatedAt: "2026-03-09T00:00:00.000Z",
    groups: change(cookieSet().groups.map((group) => ({ ...group, id: `new-${group.id}` }))),
  })
  const bodyOf = (items: OrderFormItem[]) =>
    buildUpdatePayload(
      { ...getEditValues(order()), items },
      { saved: getSavedOrder(order()), address: null },
    ).items

  it("เปลี่ยนรสแล้วราคาใหม่มาจากเซ็ตล่าสุด จำนวนเท่าเดิม และส่ง id ของรายการเดิมโดยไม่มีราคา", () => {
    const set = latestSet()
    const line = { ...savedLine(), quantity: "3" }
    const picks = { "new-drink": { cocoa: 1 }, "new-cookie": { butter: 3, nut: 2, choc: 1 } }
    const changed = chooseSet(set, picks, line)
    expect(changed).toMatchObject({
      type: "SET",
      key: "line-1",
      quantity: "3",
      unitPrice: "685.00",
    })
    expect(bodyOf([changed])).toEqual([
      {
        type: "SET",
        id: "line-1",
        setId: "set-1",
        setUpdatedAt: set.updatedAt,
        quantity: 3,
        choices: [
          { groupId: "new-drink", options: [{ skuId: "cocoa", quantity: 1 }] },
          {
            groupId: "new-cookie",
            options: [
              { skuId: "butter", quantity: 3 },
              { skuId: "nut", quantity: 2 },
              { skuId: "choc", quantity: 1 },
            ],
          },
        ],
      },
    ])
  })

  it("ยืนยันโดยไม่เปลี่ยนของ ได้รายการเดิมและราคาเดิม แม้เซ็ตล่าสุดราคาเปลี่ยน", () => {
    const set = latestSet()
    const line = savedLine()
    const picks = getCarriedPicks(set, line.components)
    expect(getChoicePrice(set, picks, line)).toEqual({
      price: "625.00",
      previousPrice: "625.00",
      isSame: true,
    })
    expect(chooseSet(set, picks, line)).toEqual(line)
  })

  it("เปลี่ยนแล้วเลือกกลับเหมือนเดิม ได้รายการเดิม โดยจำนวนเป็นที่แก้ล่าสุด", () => {
    const line = savedLine()
    const changed = chooseSet(cookieSet(), LESS_BUTTER, line)
    expect(chooseSet(cookieSet(), EXAMPLE, { ...changed, quantity: "5" })).toEqual({
      ...line,
      quantity: "5",
    })
  })

  it("ของตายตัวในเซ็ตล่าสุดเปลี่ยนไป ของที่ลูกค้าได้จึงต่างจากเดิม ต้องใช้ราคาใหม่", () => {
    const set = latestSet(([fixed, ...groups]) => [
      { ...fixed, options: [{ ...fixed.options[0], skuId: "orange", productName: "เค้กส้ม" }] },
      ...groups,
    ])
    const line = savedLine()
    expect(getChoicePrice(set, getCarriedPicks(set, line.components), line)).toEqual({
      price: "685.00",
      previousPrice: "625.00",
      isSame: false,
    })
  })

  it("เซ็ตล่าสุดให้เลือกมากขึ้น ของเดิมจึงยังไม่ครบ ไม่บอกว่าใช้ราคาเดิมได้", () => {
    const set = latestSet((groups) =>
      groups.map((group) => (group.name === "คุกกี้" ? { ...group, pickCount: 8 } : group)),
    )
    const line = savedLine()
    expect(getChoicePrice(set, getCarriedPicks(set, line.components), line).isSame).toBe(false)
  })

  it("กลุ่มเปลี่ยนชื่อ ตัวเลือกหายไป หรือจำนวนที่ต้องเลือกเปลี่ยน เหลือให้เลือกใหม่เท่าที่ขาด", () => {
    const { components } = savedLine()
    const missing = (change: (group: OrderType.SetGroup) => Partial<OrderType.SetGroup>) => {
      const set = latestSet((groups) => groups.map((group) => ({ ...group, ...change(group) })))
      return issuesOf(set, getCarriedPicks(set, components))
    }
    const cookie = (fields: (group: OrderType.SetGroup) => Partial<OrderType.SetGroup>) =>
      missing((group) => (group.name === "คุกกี้" ? fields(group) : {}))
    expect(missing((group) => (group.name === "เครื่องดื่ม" ? { name: "น้ำ" } : {}))).toEqual([
      null,
      "น้ำ เหลืออีก 1 ชิ้น",
      null,
    ])
    const withoutNut = cookie(({ options }) => ({
      options: options.filter(({ skuId }) => skuId !== "nut"),
    }))
    expect(withoutNut[2]).toBe("คุกกี้ เหลืออีก 2 ชิ้น")
    expect(cookie(() => ({ pickCount: 8 }))[2]).toBe("คุกกี้ เหลืออีก 2 ชิ้น")
    expect(cookie(() => ({ pickCount: 5 }))[2]).toBe("คุกกี้ เกินมา 1 ชิ้น")
  })

  it("ไม่รวมกับรายการอื่นแม้เลือกเหมือนกัน เพราะแต่ละรายการมี id ในออเดอร์", () => {
    const [first, second] = getEditValues(order()).items as SavedSetItem[]
    const changed = chooseSet(cookieSet(), LESS_BUTTER, first)
    const items = saveSet([first, second, setItem(LESS_BUTTER)], changed)
    expect(items.map(({ type }) => type)).toEqual(["SET", "SAVED_SET", "SET"])
    const both = saveSet(items, chooseSet(cookieSet(), LESS_BUTTER, second))
    expect(bodyOf(both)).toMatchObject([{ id: "line-1" }, { id: "line-2" }, { type: "SET" }])
    expect(saveSet(both, setItem(LESS_BUTTER))).toHaveLength(3)
    expect(restoreItem(both.slice(1), both[0], 0)).toEqual(both)
  })

  it("API ไม่รับของที่เปลี่ยน ยังจำรายการเดิมไว้ให้กลับไปใช้", () => {
    const changed = chooseSet(cookieSet(), LESS_BUTTER, savedLine())
    const refused = { index: 0, setId: "set-1", reason: "SET_CHANGED", currentSet: null } as const
    const [item] = applyRefusals([changed], [refused]) as SetItem[]
    expect(getUsableSet(item)).toBeNull()
    expect(restoreSavedSet([item], item.key)).toEqual([savedLine()])
    const plain = setItem(EXAMPLE)
    expect(restoreSavedSet([plain], plain.key)).toEqual([plain])
  })

  it("เซ็ตที่ยังไม่บันทึก บอกราคาก่อนเซ็ตถูกแก้ เฉพาะเมื่อ API ไม่รับ", () => {
    const picks = { "new-drink": { cocoa: 1 }, "new-cookie": { butter: 4, nut: 2 } }
    const currentSet = latestSet()
    const item = setItem(EXAMPLE)
    const refused = setItem(EXAMPLE, { refusal: { reason: "SET_CHANGED", currentSet } })
    expect(getChoicePrice(currentSet, picks, refused)).toMatchObject({
      price: "685.00",
      previousPrice: "625.00",
      isSame: false,
    })
    expect(getChoicePrice(cookieSet(), EXAMPLE, item).previousPrice).toBeNull()
    expect(getChoicePrice(cookieSet(), EXAMPLE).previousPrice).toBeNull()
  })

  it("บอกราคาเดิมกับราคาใหม่เมื่อไม่เท่ากันเท่านั้น", () => {
    expect(getPriceChangeText("625.00", "685.00")).toBe("ราคาเดิม ฿625 ราคาใหม่ ฿685")
    expect(getPriceChangeText("625.00", "625.00")).toBeNull()
    expect(getPriceChangeText(null, "625.00")).toBeNull()
  })
})

describe("คำเตือนของไม่พอ", () => {
  const shortagesOf = (...args: Parameters<typeof getShortages>) =>
    Object.fromEntries(
      [...getShortages(...args)].map(([skuId, { needed, available, missing, isShared }]) => [
        skuId,
        { needed, available, missing, isShared },
      ]),
    )

  it.each<[string, OrderFormItem, number]>([
    ["พอดี", skuItem({ quantity: "3", available: 3 }), 0],
    ["ขาด", skuItem({ quantity: "5", available: 3 }), 2],
    ["ถูกจองเกินสต็อกไปแล้ว ขาดทั้งจำนวนที่สั่ง", skuItem({ quantity: "2", available: -4 }), 2],
    ["เค้กสั่งทำไม่มีสต็อก", customItem({ quantity: "9" }), 0],
  ])("สินค้าเดี่ยวเหมือนเดิม: %s", (_label, item, missing) => {
    expect(getShortages([item]).get("sku-1")?.missing ?? 0).toBe(missing)
  })

  it("รวมทุกรายการที่ใช้ SKU เดียวกัน แม้แต่ละรายการดูเหมือนพอ", () => {
    // เนยเหลือ 10: เซ็ตใช้ 8 และเดี่ยวใช้ 3
    const butter = skuItem({ key: "butter", skuId: "butter", quantity: "3", available: 10 })
    const set = setItem(EXAMPLE, { quantity: "2" })
    expect(shortagesOf([set])).toEqual({})
    expect(shortagesOf([butter])).toEqual({})
    expect(shortagesOf([set, butter])).toEqual({
      butter: { needed: 11, available: 10, missing: 1, isShared: true },
    })
  })

  it("SKU เดียวกันในสองกลุ่มของเซ็ตเดียวรวมกัน แต่ไม่นับว่าใช้ร่วมกับรายการอื่น", () => {
    const item = setItem(EXAMPLE)
    const butter = item.components[2]
    const twice = { ...item, components: [butter, { ...butter, groupName: "รอบสอง", quantity: 7 }] }
    expect(shortagesOf([twice])).toEqual({
      butter: { needed: 11, available: 10, missing: 1, isShared: false },
    })
  })

  it("แก้ออเดอร์ ไม่นับยอดจองของออเดอร์นี้เองซ้ำ ทั้งรายการเดิมและที่เพิ่มใหม่", () => {
    // เนยมี 10 ออเดอร์นี้จองไว้ 8 ค้นหาใหม่จึงเห็นว่าเหลือ 2
    const order = orderDetail({ items: [savedSetLine()] })
    const { available } = getSavedOrder(order)
    const [line] = getEditValues(order).items
    const found = sellableSku({ id: "butter", stock: 10, reserved: 8 })
    const items = addSku([line], found)
    expect(shortagesOf(items, available)).toEqual({})
    const more = addSku(addSku(items, found), found)
    expect(shortagesOf(more, available)).toEqual({
      butter: { needed: 11, available: 10, missing: 1, isShared: true },
    })
  })
})
