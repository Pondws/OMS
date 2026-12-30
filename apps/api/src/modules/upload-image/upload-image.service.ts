import { imageUrl } from "../../lib/image-storage"
import { uploadImages } from "./upload-images"

export const uploadImageService = async (files: Express.Multer.File[], folder: string) => {
  const paths = await uploadImages("images", files, folder)
  return paths.map((path) => ({ url: imageUrl(path), path }))
}
