"use client"

import Image from "next/image"
import { useRouter } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { useIsHydrated } from "@/hooks/use-is-hydrated"
import { authApi } from "@/lib/auth-api"
import { handleError } from "@/lib/handle-error"
import { meQuery } from "@/lib/me-query"
import { START_PATH } from "@/lib/start-page"

import image from "../../../../public/images/login-image.webp"

const defaultValues = {
  email: "",
  password: "",
}

const schema = z.object({
  email: z.string().nonempty("กรุณากรอกอีเมล"),
  password: z.string().nonempty("กรุณากรอกรหัสผ่าน"),
})

export default function LoginPage() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const isHydrated = useIsHydrated()

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues,
  })

  const handleLogin = useMutation({
    mutationFn: authApi.login,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: meQuery.queryKey })

      router.replace(START_PATH)
    },
    onError: (error) => {
      toast.error(handleError(error))
    },
  })

  // รวมช่วงหลังล็อกอินสำเร็จที่กำลังเปลี่ยนหน้า
  const isSubmitting = handleLogin.isPending || handleLogin.isSuccess

  // ก่อน JavaScript พร้อม เบราว์เซอร์ส่งฟอร์มเอง ถ้าเป็น GET รหัสผ่านจะไปอยู่ใน URL
  return (
    <form
      method="post"
      className="grid grid-cols-1 md:grid-cols-2 h-screen gap-4 p-4"
      onSubmit={handleSubmit((values) => handleLogin.mutate(values))}
    >
      <div className="w-full h-full relative">
        <Image src={image} alt="" fill objectFit="cover" className="rounded-2xl" />
      </div>

      <div className="w-full flex justify-center items-center">
        <div className="flex flex-col gap-4 max-w-md w-full">
          <h1 className="text-2xl font-bold">เข้าสู่ระบบ</h1>
          <Input
            {...register("email")}
            label="อีเมล"
            placeholder="อีเมล"
            helperText={errors.email ? errors.email.message : ""}
            error={!!errors.email}
          />
          <Input
            {...register("password")}
            label="รหัสผ่าน"
            placeholder="รหัสผ่าน"
            type="password"
            helperText={errors.password ? errors.password.message : ""}
            error={!!errors.password}
          />
          <Button type="submit" disabled={!isHydrated || isSubmitting}>
            {isSubmitting && <Spinner />}
            เข้าสู่ระบบ
          </Button>
        </div>
      </div>
    </form>
  )
}
