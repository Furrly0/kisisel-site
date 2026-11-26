/**
 * Formspree form kimliği. Gerçek gönderim için `.env.local` içine
 * `NEXT_PUBLIC_FORMSPREE_ID=xxxxxxxx` yazın ve yeniden build alın.
 * Yer tutucu kaldığı sürece form ağ isteği atmaz, önizleme onayı gösterir.
 */
export const FORMSPREE_PLACEHOLDER = "YOUR_FORM_ID";
export const FORMSPREE_ID = process.env.NEXT_PUBLIC_FORMSPREE_ID?.trim() || FORMSPREE_PLACEHOLDER;

/** Formspree kimlikleri harf/rakamdan oluşur (ör. "xyzabcde"). */
export const isFormspreeConfigured = FORMSPREE_ID !== FORMSPREE_PLACEHOLDER && /^[A-Za-z0-9]{6,}$/.test(FORMSPREE_ID);

export const formspreeEndpoint = `https://formspree.io/f/${FORMSPREE_ID}`;
