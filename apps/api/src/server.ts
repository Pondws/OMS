import "dotenv/config"

import app from "./app"
import { startUnusedImagesJob } from "./jobs/unused-images"

const PORT = process.env.PORT || 8080

startUnusedImagesJob()

app.listen(PORT, () => {
  console.log(`API running on http://localhost:${PORT}`)
})
