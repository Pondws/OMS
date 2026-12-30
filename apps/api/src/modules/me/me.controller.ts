import { Request, Response } from "express"

import { ROLE_PERMISSIONS } from "../../permissions"

export const meController = (req: Request, res: Response) => {
  const { id, name, email, role } = req.user!
  res.json({ data: { id, name, email, role, permissions: ROLE_PERMISSIONS[role] } })
}
