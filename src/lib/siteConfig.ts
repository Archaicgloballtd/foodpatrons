// Contact details shown on the public site. Edit here, nowhere else.

export const CONTACT_EMAIL = "info@foodpatrons.com";

// WhatsApp number in international format, digits only, no "+" or spaces
// (e.g. "8801XXXXXXXXX"). Leave empty and every WhatsApp button/line on the
// site hides itself — better to show nothing than a wrong number.
export const WHATSAPP_NUMBER = "8801684848375";

export function whatsappLink(message?: string): string | null {
  if (!WHATSAPP_NUMBER) return null;
  const text = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${WHATSAPP_NUMBER}${text}`;
}
