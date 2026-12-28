import { supabase } from "./supabase"

const CACHE_ONE_YEAR = "31536000"

export const imageBucket = () => supabase.storage.from("images")

export const imageUrl = (path: string) => imageBucket().getPublicUrl(path).data.publicUrl

/** products/<uuid>.webp → products/<uuid>-sm.webp */
export const smallImagePath = (path: string) => path.replace(/\.webp$/, "-sm.webp")

export const uploadWebp = async (path: string, body: Buffer) => {
  const { error } = await imageBucket().upload(path, body, {
    contentType: "image/webp",
    cacheControl: CACHE_ONE_YEAR,
  })
  if (error) throw error
}
