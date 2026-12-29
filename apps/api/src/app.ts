import { toNodeHandler } from "better-auth/node"
import cors from "cors"
import express from "express"

import { FRONTEND_URL } from "./config"
import { auth } from "./lib/auth"
import { errorHandler } from "./middlewares/error-handler"
import { routes } from "./routes"

const app = express()

app.use(
  cors({
    origin: FRONTEND_URL,
    credentials: true,
  }),
)

app.all("/api/auth/{*any}", toNodeHandler(auth))

app.use(express.json())

app.use("/api/v1", routes)

app.use(errorHandler)

export default app
