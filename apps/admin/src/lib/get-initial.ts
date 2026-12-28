export function getInitial(name: string | undefined) {
  // สระหน้าของไทย (เ แ โ ใ ไ) เป็นตัวอักษรลำดับแรกของคำ แต่ไม่ใช่พยัญชนะต้น
  const initial = name?.replace(/[เ-ไ]/g, "").match(/[\p{L}\p{N}]/u)?.[0]
  return initial?.toUpperCase() ?? ""
}
