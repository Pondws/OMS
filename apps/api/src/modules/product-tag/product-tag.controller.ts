import { Request, Response } from "express"
import productTagService from "./product-tag.service"
import { ProductTagParams } from "./product-tag.type"
import { asyncHandler } from "../../middlewares/async-handler"
import { getSearchOptionsSchema } from "../../shard/schemas/get-search-options"

const productTagController = {
  create: async (req: Request, res: Response) => {
    const productTag = await productTagService.create(req.body)
    res.status(201).json({ data: productTag })
  },
  getAll: async (req: Request, res: Response) => {
    const productTags = await productTagService.getAll(req.query)

    res.json({
      data: productTags,
    })
  },
  getById: async (req: Request<ProductTagParams>, res: Response) => {
    const productTag = await productTagService.getById(req.params.id)

    res.json({
      data: productTag,
    })
  },
  getOptions: asyncHandler(async (req, res) => {
    const query = getSearchOptionsSchema.parse(req.query)

    const data = await productTagService.getOptions(query)

    res.json(data)
  }),
  update: async (req: Request<ProductTagParams>, res: Response) => {
    const productTag = await productTagService.update(req.params.id, req.body)

    res.status(200).json({
      data: productTag,
    })
  },
  delete: async (req: Request<ProductTagParams>, res: Response) => {
    await productTagService.delete(req.params.id)
    res.status(204).json({
      message: "ลบแท็กสินค้าเรียบร้อย",
    })
  },
}

export default productTagController
