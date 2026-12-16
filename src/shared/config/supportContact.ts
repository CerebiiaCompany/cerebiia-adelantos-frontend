// ⚠️ AGNOSTIC — WhatsApp support contact (build-time env)

/**
 * Número de la línea de soporte en WhatsApp (E.164 sin "+"): +57 315 468 9544.
 *
 * Fijo en el código a propósito: no se puede sobrescribir por variable de entorno,
 * para que ningún entorno (Vercel, .env) muestre otro número.
 */
export const WHATSAPP_SUPPORT_PHONE = "573154689544";

const FALLBACK_SUPPORT_EMAIL = "soporte@cerebiia.com";

/** Correo de soporte que se muestra como alternativa (override: VITE_SUPPORT_EMAIL). */
export function getSupportEmail(): string {
  const fromEnv = (import.meta.env.VITE_SUPPORT_EMAIL as string | undefined)?.trim();
  return fromEnv || FALLBACK_SUPPORT_EMAIL;
}

const FALLBACK_WHATSAPP_SUPPORT_MESSAGE =
  "Hola, necesito ayuda con ZÜPA.";

function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}

export function getWhatsAppSupportPhone(): string {
  return WHATSAPP_SUPPORT_PHONE;
}

export function getWhatsAppSupportMessage(): string {
  const fromEnv = (
    import.meta.env.VITE_WHATSAPP_SUPPORT_MESSAGE as string | undefined
  )?.trim();
  return fromEnv || FALLBACK_WHATSAPP_SUPPORT_MESSAGE;
}

export function buildWhatsAppSupportUrl(
  phone: string = getWhatsAppSupportPhone(),
  message: string = getWhatsAppSupportMessage(),
): string {
  const digits = digitsOnly(phone);
  if (!digits) return "";

  const base = `https://wa.me/${digits}`;
  const text = message.trim();
  if (!text) return base;
  return `${base}?text=${encodeURIComponent(text)}`;
}
