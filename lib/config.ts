/** White-label settings. Override per vendor with env vars on Vercel. */
export const STORE_NAME = process.env.NEXT_PUBLIC_STORE_NAME || "Tu Tienda";

/** Store WhatsApp number in international format (e.g. 5491112345678). Optional. */
export const STORE_WHATSAPP = process.env.NEXT_PUBLIC_STORE_WHATSAPP || "";
