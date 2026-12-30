import { fromNodeHeaders } from "better-auth/node"
import { NextFunction, Request, Response } from "express"

import { auth } from "../lib/auth"

export const authenticate = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    })

    if (!session) {
      return res.status(401).json({ message: "Unauthorized" })
    }

    const { id, name, email, role } = session.user
    req.user = { id, name, email, role }

    next()
  } catch (error) {
    next(error)
  }
}
