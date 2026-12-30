/** ช่องว่างหัวท้ายไม่นับ เพราะไม่ได้ช่วยให้ผลแคบลง */
export const isSearchTooShort = (search: string, minLength: number) =>
  search.trim().length < minLength
