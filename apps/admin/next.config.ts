import type { NextConfig } from "next"

import { START_PAGE } from "./src/lib/start-page"

// URL เดิมของหน้าในโมดูลสินค้า ใช้ redirect แบบชั่วคราวเผื่อยังต้องปรับ URL อีก
const MOVED_PAGES = [
  ["/product", "/products"],
  ["/product-category", "/products/categories"],
  ["/product-tag", "/products/tags"],
  ["/product-variant", "/products/attributes"],
]

const nextConfig: NextConfig = {
  // root ของ repo มี package-lock.json อีกไฟล์ ต้องระบุเองไม่ให้ Next.js เดาผิด
  turbopack: { root: __dirname },
  redirects: async () => [
    // ยังไม่มีแดชบอร์ด
    { source: "/dashboard", destination: START_PAGE, permanent: false },
    ...MOVED_PAGES.flatMap(([from, to]) => [
      { source: from, destination: to, permanent: false },
      { source: `${from}/create`, destination: `${to}/new`, permanent: false },
      { source: `${from}/edit/:id`, destination: `${to}/:id`, permanent: false },
    ]),
  ],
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
