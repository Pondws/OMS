"use client"

import { memo } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import type { z } from "zod"

import { MasterDataForm } from "@/components/shared/master-data-form"
import { Input } from "@/components/ui/input"

import { productCategoryApi } from "./product-category.api"
import { PRODUCT_CATEGORY } from "./product-category.const"
import { productCategoryFormSchema } from "./product-category.schema"

type FormValues = z.infer<typeof productCategoryFormSchema>

const defaultValues: FormValues = {
  name: "",
  status: "ACTIVE",
}

function ProductCategoryFormComp({ id }: { id?: string }) {
  const form = useForm<FormValues>({
    resolver: zodResolver(productCategoryFormSchema),
    defaultValues,
  })
  const {
    register,
    formState: { errors },
  } = form

  return (
    <MasterDataForm
      id={id}
      config={PRODUCT_CATEGORY}
      api={productCategoryApi}
      form={form}
      title="ข้อมูลหมวดหมู่สินค้า"
    >
      <div className="grid md:grid-cols-2">
        <div className="col-span-1">
          <Input
            {...register("name")}
            label="ชื่อหมวดหมู่สินค้า"
            placeholder="กรุณากรอกชื่อหมวดหมู่สินค้า"
            helperText={errors.name?.message}
            error={!!errors.name}
          />
        </div>
      </div>
    </MasterDataForm>
  )
}

export const ProductCategoryForm = memo(ProductCategoryFormComp)
