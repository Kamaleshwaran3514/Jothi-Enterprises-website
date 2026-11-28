/** Normalizes +91 / 0 prefixed, spaced or dashed Indian mobile numbers to 10 digits. */
export function normalizeIndianPhone(value: string): string {
  return value.replace(/[\s\-()]/g, '').replace(/^(?:\+?91|0)/, '');
}

export const isIndianMobile = (value: string): boolean => /^[6-9][0-9]{9}$/.test(normalizeIndianPhone(value));
