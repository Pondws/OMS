import { apiClient } from "./api-client"

export const uploadImageApi = async (folder: string, files: File[]) => {
  const form = new FormData()
  form.append("folder", folder)
  files.forEach((file) => form.append("images", file))

  const res = await apiClient.post("/upload-image", form, {
    headers: { "Content-Type": "multipart/form-data" },
  })
  return res.data.data
}
