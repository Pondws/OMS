import "dotenv/config"

const frontendUrl = process.env.FRONTEND_URL
if (!frontendUrl) throw new Error("FRONTEND_URL is not set")

export const FRONTEND_URL = frontendUrl
