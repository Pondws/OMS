"use client"

import { memo } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import type { z } from "zod"

import { MasterDataForm } from "@/components/shared/master-data-form"
import { Input } from "@/components/ui/input"

import { productTagApi } from "./product-tag.api"
import { PRODUCT_TAG } from "./product-tag.const"
import { productTagFormSchema } from "./product-tag.schema"

type FormValues = z.infer<typeof productTagFormSchema>

const defaultValues: FormValues = {
  name: "",
  status: "ACTIVE",
}

function ProductTagFormComp({ id }: { id?: string }) {
  const form = useForm<FormValues>({ resolver: zodResolver(productTagFormSchema), defaultValues })
  const {
    register,
    formState: { errors },
  } = form

  return (
    <MasterDataForm
      id={id}
      config={PRODUCT_TAG}
      api={productTagApi}
      form={form}
      title="ข้อมูลแท็กสินค้า"
    >
      <div className="grid md:grid-cols-2">
        <div className="col-span-1">
          <Input
            {...register("name")}
            label="ชื่อแท็กสินค้า"
            placeholder="กรุณากรอกชื่อแท็กสินค้า"
            helperText={errors.name?.message}
            error={!!errors.name}
          />
        </div>
      </div>
    </MasterDataForm>
  )
}

export const ProductTagForm = memo(ProductTagFormComp)
