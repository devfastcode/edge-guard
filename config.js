import { readFile } from 'node:fs/promises';

export function validateRules(rules) {
  if (!Array.isArray(rules) || !rules.length) throw new TypeError('rules must be a nonempty array');
  const seen = new Set();
  for (const rule of rules) {
    if (typeof rule.prefix !== 'string' || !rule.prefix.startsWith('/')) throw new TypeError('rule prefix must start with /');
    if (!Number.isInteger(rule.limit) || rule.limit < 1) throw new RangeError('rule limit must be positive');
    if (!Number.isInteger(rule.windowMs) || rule.windowMs < 1) throw new RangeError('rule windowMs must be positive');
    const key = `${rule.method ?? '*'} ${rule.prefix}`;
    if (seen.has(key)) throw new Error(`duplicate rule: ${key}`);
    seen.add(key);
  }
  return rules;
}

export async function loadRules(file) {
  return validateRules(JSON.parse(await readFile(file, 'utf8')));
}
