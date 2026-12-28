"use client"

import { memo, useEffect } from "react"
import { z } from "zod"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm, useWatch } from "react-hook-form"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Header } from "@/components/layout/header"
import { CardBody } from "@/components/shared/card-body"
import { FormSelect } from "@/components/shared/form-select"
import { productTagApi } from "./product-tag.api"
import { useRouter } from "next/navigation"
import { ProductTagType } from "./product-tag.types"
import { PRODUCT_TAG } from "./product-tag.const"

import { toast } from "sonner"
import { handleError } from "@/lib/handle-error"
import { Helper } from "@/lib/helper-function"
import { ArrowLeft, Save } from "lucide-react"
import { STATUS } from "@/lib/options"

const schema = z.object({
  name: z.string().nonempty("Name is required"),
  status: z.enum(["ACTIVE", "INACTIVE"]),
})

type FormValues = z.infer<typeof schema>

const defaultValues: FormValues = {
  name: "",
  status: "ACTIVE",
}

function ProductTagFormComp(props: { id?: string }) {
  const { id } = props
  const router = useRouter()
  const queryClient = useQueryClient()

  const {
    control,
    register,
    handleSubmit,
    setValue,
    formState: { errors, isDirty },
    reset,
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues,
  })

  const value = useWatch({
    control,
  })

  const { data } = useQuery({
    queryKey: ["product-tag", id],
    queryFn: () => {
      if (!id) throw new Error("ID is required")
      return productTagApi.getByID(id)
    },
    enabled: !!id,
  })

  useEffect(() => {
    if (data) reset(data)
  }, [data, reset])

  const { mutate, isPending } = useMutation({
    mutationFn: (value: ProductTagType.ProductTagForm) => {
      if (id) {
        return productTagApi.update(id, value)
      } else {
        return productTagApi.create(value)
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["product-tag"] })
      toast.success("บันทึกข้อมูลสำเร็จ")
      router.push(PRODUCT_TAG.path())
    },
    onError: (error) => toast.error(handleError(error)),
  })

  return (
    <div className="p-4">
      <Header
        routes={[
          { name: PRODUCT_TAG.name, path: PRODUCT_TAG.path() },
          { name: PRODUCT_TAG.text(id ? "update" : "create"), path: "" },
        ]}
        title={PRODUCT_TAG.text(id ? "update" : "create")}
        actionButton={
          <>
            <Button
              onClick={() => router.push(PRODUCT_TAG.path())}
              size="lg"
              className="px-8"
              variant="outline"
            >
              <ArrowLeft />
              กลับ
            </Button>
            <Button
              type="submit"
              size="lg"
              className="px-8"
              disabled={!isDirty || isPending}
              onClick={handleSubmit((values) => mutate(values))}
            >
              <Save />
              บันทึก
            </Button>
          </>
        }
      />

      {/* <form onSubmit={() => }> */}
      <CardBody
        title="ข้อมูลแท็กสินค้า"
        action={
          <FormSelect
            className={Helper.handleColorStatus(value?.status)}
            options={STATUS}
            value={value.status}
            onChange={(value) => {
              if (value === "ACTIVE" || value === "INACTIVE") {
                setValue("status", value, { shouldDirty: true })
              }
            }}
          />
        }
      >
        <div className="grid md:grid-cols-2">
          <div className="col-span-1">
            <Input
              {...register("name")}
              label="ชื่อแท็กสินค้า"
              placeholder="กรุณากรอกชื่อแท็กสินค้า"
              helperText={errors.name ? errors.name.message : ""}
              error={!!errors.name}
            />
          </div>
        </div>
      </CardBody>
      {/* </form> */}
    </div>
  )
}

export const ProductTagForm = memo(ProductTagFormComp)
