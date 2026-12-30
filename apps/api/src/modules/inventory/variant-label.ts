type VariantRow = {
  product: { attributes: { attributeId: string; sortOrder: number }[] }
  values: { option: { name: string; attributeId: string } }[]
}

export function variantLabel(row: VariantRow) {
  const order = new Map(row.product.attributes.map((o) => [o.attributeId, o.sortOrder]))
  return [...row.values]
    .sort((a, b) => (order.get(a.option.attributeId) ?? 0) - (order.get(b.option.attributeId) ?? 0))
    .map((v) => v.option.name)
    .join(" / ")
}
