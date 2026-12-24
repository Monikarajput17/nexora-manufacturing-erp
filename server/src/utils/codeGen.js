import crypto from 'node:crypto';

export function generateDocCode(prefix, digits = 4) {
  const min = 10 ** Math.max(1, digits - 1);
  const max = 10 ** Math.max(1, digits) - 1;
  const num = crypto.randomInt(min, max + 1);
  const suffix = crypto.randomBytes(1).toString('hex').toUpperCase();
  return `${prefix}-${num}${suffix}`;
}
