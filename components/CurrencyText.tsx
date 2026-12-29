export function formatIDR(n: number) {
  if (!Number.isFinite(n)) return "Rp 0";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(n);
}

export function formatNum(n: number, digits = 2) {
  if (!Number.isFinite(n)) return "0";
  return new Intl.NumberFormat("id-ID", { maximumFractionDigits: digits }).format(n);
}
