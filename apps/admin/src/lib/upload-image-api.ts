import { apiClient } from "./api-client"

export const MAX_IMAGE_MB = 5 // ตรงกับ upload-image.middleware.ts ของ API

export const postImages = async (path: string, folder: string, files: File[]) => {
  const form = new FormData()
  form.append("folder", folder)
  files.forEach((file) => form.append("images", file))

  const res = await apiClient.post(path, form, {
    headers: { "Content-Type": "multipart/form-data" },
    timeout: 60_000,
    timeoutErrorMessage: "อัปโหลดนานเกินไป กรุณาลองใหม่",
  })
  return res.data
}

export const uploadImageApi = async (folder: string, files: File[]) => {
  const { data } = await postImages("/upload-image", folder, files)
  return data
}
