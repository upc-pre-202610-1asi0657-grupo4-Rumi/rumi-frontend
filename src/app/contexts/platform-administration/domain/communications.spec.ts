import { describe, expect, it } from 'vitest';
import {
  buildDemoSms,
  gsm7Length,
  pdfError,
  pdfLimit,
  smsFooter,
  smsLimit,
} from './communications';

describe('GSM-7 SMS', () => {
  it('counts extension characters as two septets', () => {
    expect(gsm7Length('Hola {}[]^~€')).toBe(19);
  });

  it.each(['á', 'a\u0301', 'ñ', 'Ñ', '👋'])('blocks %s without switching encoding', (character) => {
    expect(gsm7Length(character)).toBeNull();
  });

  it('counts the fixed demo prefix and notice toward the 160-septet limit', () => {
    expect(buildDemoSms('Hola')).toBe('[PRUEBA] Hola\n' + smsFooter);
    const overhead = gsm7Length(buildDemoSms('')) ?? 0;
    expect(gsm7Length(buildDemoSms('a'.repeat(smsLimit - overhead)))).toBe(160);
    expect(gsm7Length(buildDemoSms('a'.repeat(smsLimit - overhead + 1)))).toBe(161);
  });
});

describe('email PDF attachment', () => {
  it('accepts one valid PDF at exactly 5 MB', async () => {
    const file = new File(['%PDF-', new Uint8Array(pdfLimit - 5)], 'notice.PDF', {
      type: 'application/pdf',
    });
    expect(await pdfError(file)).toBeNull();
  });

  it('rejects a PDF one byte over the limit', async () => {
    const file = new File(['%PDF-', new Uint8Array(pdfLimit - 4)], 'notice.pdf', {
      type: 'application/pdf',
    });
    expect(await pdfError(file)).toBe('size');
  });

  it.each([
    { name: 'notice.pdf', content: 'not a PDF', type: 'application/pdf' },
    { name: 'notice.pdf', content: '%PDF-', type: 'text/plain' },
    { name: 'notice.txt', content: '%PDF-', type: 'application/pdf' },
  ])('rejects a mismatched file format', async ({ name, content, type }) => {
    expect(await pdfError(new File([content], name, { type }))).toBe('type');
  });
});
