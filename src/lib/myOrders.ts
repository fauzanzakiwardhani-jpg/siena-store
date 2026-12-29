// Daftar invoice disimpan di browser pembeli (tanpa akun/login).
const KEY = 'siena-orders';

export function getMyOrders(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export function rememberOrder(invoice: string) {
  try {
    localStorage.setItem(KEY, JSON.stringify([invoice, ...getMyOrders().filter((i) => i !== invoice)].slice(0, 30)));
  } catch {}
}
