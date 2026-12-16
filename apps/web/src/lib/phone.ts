/**
 * Nigerian phone numbers. People type them the local way ("0801 234 5678"),
 * and the API wants E.164 ("+2348012345678").
 */

/** "0801 234 5678", "+234 801 234 5678" or "2348012345678" → "+2348012345678". Null if it is not a Nigerian mobile number. */
export function toE164(input: string): string | null {
  const n = input.replace(/[\s\-()]/g, '');
  if (/^\+234[789][01]\d{8}$/.test(n)) return n;
  if (/^234[789][01]\d{8}$/.test(n)) return `+${n}`;
  if (/^0[789][01]\d{8}$/.test(n)) return `+234${n.slice(1)}`;
  return null;
}

/** "+2348012345678" → "0801 234 5678". Other numbers come back as they are. */
export function formatPhone(e164?: string) {
  if (!e164) return 'Not provided';
  if (!/^\+234\d{10}$/.test(e164)) return e164;
  const local = `0${e164.slice(4)}`;
  return `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}`;
}

export const PHONE_ERROR = 'Enter an 11-digit phone number, like 0803 123 4567.';
