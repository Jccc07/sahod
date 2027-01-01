/** Returns the signed amount in centavos, or null if the email is not a readable transaction. */
export function parseMariBank(text: string): number | null {
  if (/\bOTP\b|failed|declined|unsuccessful/i.test(text)) return null;
  const m = text.match(/Transfer amount:\s*(?:PHP|₱)\s?([\d,]+(?:\.\d{1,2})?)/i) ?? text.match(/(?:PHP|₱)\s?([\d,]+(?:\.\d{1,2})?)/i);
  if (!m) return null;
  const v = Math.round(Number(m[1].replace(/,/g, '')) * 100);
  if (/you have received a fund transfer/i.test(text)) return v;
  if (/your transfer of .{1,30}? is successful/i.test(text)) return -v;
  if (/received|credited|cash[- ]?in|refund|interest earned/i.test(text)) return v;
  return /sent|paid|payment|debited|deducted|withdr|purchase|spent/i.test(text) ? -v : null;
}
