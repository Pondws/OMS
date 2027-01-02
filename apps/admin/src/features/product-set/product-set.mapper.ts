import type { OrderType } from "@/features/order"
import { toSatang } from "@/lib/satang"

import { getDefaults, getPickRule } from "./product-set.rules"
import type { ProductSetFormValues, SetOptionValues } from "./product-set.schema"
import type { ProductSetType } from "./product-set.types"

export const toFormValues = (set: ProductSetType.ProductSet): ProductSetFormValues => ({
  name: set.name,
  description: set.description ?? "",
  image: set.image,
  price: set.price,
  status: set.status,
  updatedAt: set.updatedAt,
  groups: set.groups.map(({ name, pickCount, maxPerOption, options }) => ({
    kind: options.length > 1 ? "CHOICE" : "FIXED",
    name: name ?? "",
    pickCount: String(pickCount),
    canRepeat: maxPerOption !== 1,
    maxPerOption: maxPerOption === null || maxPerOption === 1 ? "" : String(maxPerOption),
    options: options.map(({ extraPrice, defaultQuantity, ...option }) => ({
      ...option,
      extraPrice: toSatang(extraPrice) ? extraPrice : "",
      defaultQuantity: defaultQuantity ? String(defaultQuantity) : "",
    })),
  })),
})

export const toOptionValues = ({ id, ...sku }: OrderType.SellableSku): SetOptionValues => ({
  ...sku,
  skuId: id,
  unavailableReason: null,
  extraPrice: "",
  defaultQuantity: "",
})

export const toPayload = (values: ProductSetFormValues): ProductSetType.ProductSetForm => ({
  name: values.name,
  description: values.description || null,
  imagePath: values.image?.path ?? null,
  price: values.price,
  status: values.status,
  updatedAt: values.updatedAt,
  groups: values.groups.map((group) => {
    const defaults = getDefaults(group)
    return {
      name: group.kind === "CHOICE" ? group.name : null,
      ...getPickRule(group),
      options: group.options.map(({ skuId, extraPrice }, index) => ({
        skuId,
        extraPrice: (group.kind === "CHOICE" && extraPrice) || "0",
        defaultQuantity: defaults[index],
      })),
    }
  }),
})
