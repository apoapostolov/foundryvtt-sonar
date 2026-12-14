import { convertCents, gradeForUsdCents, normalizeCurrency } from '../server/currency.js';

const rates = { USD: 1, EUR: 0.92, GBP: 0.78, NZD: 1.7 };
const checks = [
  ['same currency', convertCents(40000, 'USD', 'USD', rates), 40000],
  ['source to display', convertCents(40000, 'NZD', 'USD', rates), 23529],
  ['display to source', convertCents(23529, 'USD', 'NZD', rates), 39999],
  ['unknown target', convertCents(5000, 'USD', 'XXX', rates), null],
  ['invalid amount', convertCents(Number.NaN, 'USD', 'EUR', rates), null],
  ['normalize code', normalizeCurrency('gbp'), 'GBP'],
  ['reject unknown code', normalizeCurrency('XYZ'), ''],
  ['grade boundary', gradeForUsdCents(2500), 'rare'],
];

for (const [name, actual, expected] of checks) {
  if (actual !== expected) throw new Error(`${name}: expected ${expected}, got ${actual}`);
}
console.log(JSON.stringify({ checks: checks.length, ok: true }));
