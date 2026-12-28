import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  // root ของ repo มี package-lock.json อีกไฟล์ ต้องระบุเองไม่ให้ Next.js เดาผิด
  turbopack: { root: __dirname },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).hostname,
        pathname: "/storage/v1/object/public/images/**",
      },
    ],
  },
}

export default nextConfig
