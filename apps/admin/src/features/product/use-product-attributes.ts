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
  /** ค่าที่โหลดมา ใช้คืนค่าเมื่อเอาตัวเลือกออกแล้วเพิ่มหรือติ๊กกลับ */
  savedSkus: SkuRow[]
  savedAttributes: ProductAttribute[]
  savedImageGroups: ImageGroup[]
}

/** แก้ตัวเลือกของสินค้า โดยอัปเดต SKU และกลุ่มรูปให้ตรงกันทุกครั้ง */
export function useProductAttributes({
  getValues,
  setValue,
  clearErrors,
  savedSkus,
  savedAttributes,
  savedImageGroups,
}: Params) {
  const savedOptionIds = new Set(savedSkus.flatMap((s) => s.optionIds))
  const canSelect = (attribute: ProductAttribute, optionId: string) =>
    canSelectOption(attribute, optionId, savedOptionIds)

  const hasGroupImages = () => getValues("imageGroups").some((g) => g.images.length > 0)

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

    changeAttributes: (selected: AutocompleteOption<VariantAttributeOption>[]) => {
      // ถ้าคืนการใช้รูปตอนที่มีรูปของตัวเลือกอื่นอยู่ ชุดของกลุ่มจะเปลี่ยนและรูปเหล่านั้นหาย จึงให้ผู้ใช้ติ๊กเอง
      const saved = hasGroupImages() ? [] : savedAttributes
      applyAttributes(mergeAttributes(selected, getValues("attributes"), saved))
    },

    removeAttribute: (index: number) =>
      applyAttributes(getValues("attributes").filter((_, i) => i !== index)),

    toggleValue: (index: number, optionId: string) =>
      applyAttributes(toggleOption(getValues("attributes"), index, optionId)),

    toggleAllValues: (index: number, selectAll: boolean) =>
      applyAttributes(toggleAllOptions(getValues("attributes"), index, selectAll, canSelect)),

    toggleImageAttribute: (index: number) => {
      // ถ้าอัปโหลดรูปตามตัวเลือกไว้แล้ว ให้ถามยืนยันก่อน เพราะรูปจะหายทั้งหมด
      if (hasGroupImages() && !window.confirm("รูปตามตัวเลือกที่อัปโหลดไว้จะถูกล้างทั้งหมด ต้องการทำต่อไหม?")) {
        return
      }

      const next = toggleShowImage(getValues("attributes"), index)
      setAttributes(next)
      // ชุดของตัวเลือกที่มีผลต่อรูปเปลี่ยน กลุ่มในฟอร์มจึงใช้ไม่ได้แล้ว แต่อาจกลับไปตรงกับชุดที่โหลดมา
      setValue("imageGroups", buildImageGroups(next, [], savedImageGroups), { shouldDirty: true })
    },
  }
}
