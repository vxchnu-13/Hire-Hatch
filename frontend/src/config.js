// Empty on your computer (Vite proxies /api). On Vercel: the backend's public address.
export const API = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '')
