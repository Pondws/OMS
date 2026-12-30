import type { UseFormReturn } from "react-hook-form"

import type { AutocompleteOption } from "@/components/shared/autocomplete"

import {
  buildImageGroups,
  buildSkus,
  canSelectOption,
  mergeAttributes,
  toggleAllOptions,
  toggleOption,
  toggleShowImage,
} from "./product-sku"
import type {
  ImageGroup,
  ProductAttribute,
  ProductFormValues,
  SkuRow,
  VariantAttributeOption,
} from "./product.schema"

type Params = Pick<UseFormReturn<ProductFormValues>, "getValues" | "setValue" | "clearErrors"> & {
  /** SKU และกลุ่มรูปที่โหลดมา ใช้คืนค่าเมื่อเอาตัวเลือกออกแล้วติ๊กกลับ */
  savedSkus: SkuRow[]
  savedImageGroups: ImageGroup[]
}

/** แก้ตัวเลือกของสินค้า โดยอัปเดต SKU และกลุ่มรูปให้ตรงกันทุกครั้ง */
export function useProductAttributes({
  getValues,
  setValue,
  clearErrors,
  savedSkus,
  savedImageGroups,
}: Params) {
  const savedOptionIds = new Set(savedSkus.flatMap((s) => s.optionIds))
  const canSelect = (attribute: ProductAttribute, optionId: string) =>
    canSelectOption(attribute, optionId, savedOptionIds)

  const setAttributes = (next: ProductAttribute[]) =>
    setValue("attributes", next, { shouldDirty: true, shouldValidate: true })

  const applyAttributes = (next: ProductAttribute[]) => {
    setAttributes(next)
    setValue("skus", buildSkus(next, getValues("skus"), savedSkus, getValues("skuPrefix")), {
      shouldDirty: true,
    })
    // error ผูกกับลำดับแถว ซึ่งตอนนี้อาจเป็น SKU อื่นแล้ว
    clearErrors("skus")
    setValue("imageGroups", buildImageGroups(next, getValues("imageGroups"), savedImageGroups), {
      shouldDirty: true,
    })
  }

  return {
    canSelect,

    changeAttributes: (selected: AutocompleteOption<VariantAttributeOption>[]) =>
      applyAttributes(mergeAttributes(selected, getValues("attributes"))),

    removeAttribute: (index: number) =>
      applyAttributes(getValues("attributes").filter((_, i) => i !== index)),

    toggleValue: (index: number, optionId: string) =>
      applyAttributes(toggleOption(getValues("attributes"), index, optionId)),

    toggleAllValues: (index: number, selectAll: boolean) =>
      applyAttributes(toggleAllOptions(getValues("attributes"), index, selectAll, canSelect)),

    toggleImageAttribute: (index: number) => {
      // ถ้าอัปโหลดรูปตามตัวเลือกไว้แล้ว ให้ถามยืนยันก่อน เพราะรูปจะหายทั้งหมด
      const hasImages = getValues("imageGroups").some((g) => g.images.length > 0)
      if (hasImages && !window.confirm("รูปตามตัวเลือกที่อัปโหลดไว้จะถูกล้างทั้งหมด ต้องการทำต่อไหม?")) {
        return
      }

      const next = toggleShowImage(getValues("attributes"), index)
      setAttributes(next)
      // ชุดของตัวเลือกที่มีผลต่อรูปเปลี่ยน กลุ่มเดิมจึงใช้ไม่ได้แล้ว
      setValue("imageGroups", buildImageGroups(next, []), { shouldDirty: true })
    },
  }
}
