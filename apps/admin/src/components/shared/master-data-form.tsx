"use client"

import { useRouter } from "next/navigation"
import { useEffect, type ReactNode } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { ArrowLeft, Save } from "lucide-react"
import { Controller, type FieldValues, type Path, type UseFormReturn } from "react-hook-form"
import { toast } from "sonner"

import { Header } from "@/components/layout/header"
import { CardBody } from "@/components/shared/card-body"
import { FormSelect } from "@/components/shared/form-select"
import { Button } from "@/components/ui/button"
import type { ModuleConfig } from "@/lib/create-module-config"
import { handleError } from "@/lib/handle-error"
import { Helper } from "@/lib/helper-function"
import { STATUS } from "@/lib/options"
import type { Status } from "@/types/status-type"

type Props<TForm extends FieldValues> = {
  /** มี id = แก้ไข ไม่มี = สร้าง */
  id?: string
  config: ModuleConfig
  api: {
    getByID: (id: string) => Promise<TForm>
    create: (data: TForm) => Promise<unknown>
    update: (id: string, data: TForm) => Promise<unknown>
  }
  /** แต่ละโมดูลเรียก useForm เอง เพราะ schema และ field ต่างกัน */
  form: UseFormReturn<TForm>
  title: string
  /** field ของโมดูล ยกเว้นสถานะที่อยู่บนหัวการ์ด */
  children: ReactNode
}

/** โครงฟอร์มของข้อมูลหลัก เช่น หมวดหมู่ แท็ก: โหลด บันทึก ปุ่ม และสถานะ */
export function MasterDataForm<TForm extends FieldValues & { status: Status }>({
  id,
  config,
  api,
  form,
  title,
  children,
}: Props<TForm>) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const {
    control,
    handleSubmit,
    reset,
    formState: { isDirty },
  } = form

  const actionText = config.text(id ? "update" : "create")
  const backToList = () => router.push(config.path.list)

  const { data, isFetching, refetch } = useQuery({
    queryKey: config.queryKey.detail(id ?? ""),
    queryFn: () => api.getByID(id!),
    enabled: !!id,
  })

  // แก้ไขได้เมื่อโหลดข้อมูลเดิมแล้วเท่านั้น ไม่งั้นค่าเริ่มต้นของฟอร์มจะไปทับข้อมูลเดิม
  const isReady = !id || !!data

  useEffect(() => {
    if (data) reset(data)
  }, [data, reset])

  const { mutate, isPending } = useMutation({
    mutationFn: (values: TForm) => (id ? api.update(id, values) : api.create(values)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: config.queryKey.all })
      toast.success("บันทึกข้อมูลสำเร็จ")
      backToList()
    },
    onError: (error) => toast.error(handleError(error)),
  })

  return (
    <div className="p-4">
      <Header
        routes={[
          { name: config.name, path: config.path.list },
          { name: actionText, path: "" },
        ]}
        title={actionText}
        actionButton={
          <>
            <Button onClick={backToList} size="lg" className="px-8" variant="outline">
              <ArrowLeft />
              กลับ
            </Button>
            <Button
              type="submit"
              size="lg"
              className="px-8"
              disabled={!isReady || !isDirty || isPending}
              onClick={handleSubmit((values) => mutate(values))}
            >
              <Save />
              บันทึก
            </Button>
          </>
        }
      />

      <CardBody
        title={title}
        action={
          isReady && (
            <Controller
              control={control}
              name={"status" as Path<TForm>}
              render={({ field }) => (
                <FormSelect
                  className={Helper.handleColorStatus(field.value)}
                  options={STATUS}
                  value={field.value}
                  onChange={(value) => {
                    if (value === "ACTIVE" || value === "INACTIVE") field.onChange(value)
                  }}
                />
              )}
            />
          )
        }
      >
        {isReady ? (
          children
        ) : isFetching ? (
          <p className="text-center text-muted-foreground">กำลังโหลด...</p>
        ) : (
          <div role="alert" className="flex flex-col items-center gap-2 text-muted-foreground">
            โหลดข้อมูลไม่สำเร็จ
            <Button type="button" variant="outline" size="sm" onClick={() => refetch()}>
              ลองใหม่
            </Button>
          </div>
        )}
      </CardBody>
    </div>
  )
}
