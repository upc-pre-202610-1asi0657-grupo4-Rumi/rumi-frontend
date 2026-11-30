const basic = new Set(
  `@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !"#¤%&'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà`,
);
const extended = new Set('^{}\\[~]|€\f');
const prohibited = /[ñÑ]|\p{M}/u;

export const smsLimit = 160;
export const smsFooter = 'Rumi no es alerta oficial';
export const smsDemoPrefix = '[PRUEBA]';
export const smsDemoUnitCost = 0.18;

export function gsm7Length(text: string): number | null {
  let length = 0;
  for (const character of text) {
    if (prohibited.test(character.normalize('NFD'))) return null;
    if (extended.has(character)) length += 2;
    else if (basic.has(character)) length++;
    else return null;
  }
  return length;
}

export function buildDemoSms(body: string): string {
  return smsDemoPrefix + ' ' + body.trim() + '\n' + smsFooter;
}

export const pdfLimit = 5_000_000;

export async function pdfError(file: File): Promise<'type' | 'size' | null> {
  if (file.size > pdfLimit) return 'size';
  if (file.type !== 'application/pdf' || !/\.pdf$/i.test(file.name)) return 'type';
  const signature = await file.slice(0, 5).text();
  return signature === '%PDF-' ? null : 'type';
}
