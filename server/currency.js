export const CURRENCIES = [
  { code: 'USD', name: 'US dollar' },
  { code: 'EUR', name: 'Euro' },
  { code: 'GBP', name: 'British pound' },
  { code: 'CAD', name: 'Canadian dollar' },
  { code: 'AUD', name: 'Australian dollar' },
  { code: 'NZD', name: 'New Zealand dollar' },
  { code: 'CHF', name: 'Swiss franc' },
  { code: 'JPY', name: 'Japanese yen' },
  { code: 'CNY', name: 'Chinese yuan' },
  { code: 'HKD', name: 'Hong Kong dollar' },
  { code: 'SGD', name: 'Singapore dollar' },
  { code: 'INR', name: 'Indian rupee' },
  { code: 'KRW', name: 'South Korean won' },
  { code: 'BRL', name: 'Brazilian real' },
  { code: 'MXN', name: 'Mexican peso' },
  { code: 'ZAR', name: 'South African rand' },
  { code: 'SEK', name: 'Swedish krona' },
  { code: 'NOK', name: 'Norwegian krone' },
  { code: 'DKK', name: 'Danish krone' },
  { code: 'PLN', name: 'Polish zloty' },
  { code: 'CZK', name: 'Czech koruna' },
  { code: 'HUF', name: 'Hungarian forint' },
  { code: 'RON', name: 'Romanian leu' },
  { code: 'TRY', name: 'Turkish lira' },
  { code: 'ILS', name: 'Israeli shekel' },
  { code: 'THB', name: 'Thai baht' },
  { code: 'IDR', name: 'Indonesian rupiah' },
  { code: 'MYR', name: 'Malaysian ringgit' },
  { code: 'PHP', name: 'Philippine peso' },
  { code: 'ISK', name: 'Icelandic krona' },
];

const RATE_URL = 'https://api.frankfurter.dev/v1/latest?from=USD';
const TTL_MS = 12 * 60 * 60 * 1000;
let cache = null;

export function gradeForUsdCents(cents) {
  if (!Number.isFinite(cents) || cents < 0) return 'common';
  const amount = cents / 100;
  if (amount <= 5) return 'common';
  if (amount <= 10) return 'uncommon';
  if (amount <= 25) return 'rare';
  if (amount <= 50) return 'epic';
  if (amount <= 100) return 'legendary';
  return 'mythic';
}

export function convertCents(cents, from, to, rates) {
  if (!Number.isFinite(cents) || cents < 0) return null;
  const source = String(from || '').toUpperCase();
  const target = String(to || '').toUpperCase();
  if (!source || !target) return null;
  if (source === target) return Math.round(cents);
  const fromRate = rates?.[source];
  const toRate = rates?.[target];
  if (!Number.isFinite(fromRate) || fromRate <= 0 || !Number.isFinite(toRate) || toRate <= 0) return null;
  return Math.round((cents / fromRate) * toRate);
}

export async function getRates() {
  if (cache && Date.now() - cache.fetchedAt < TTL_MS) return cache.rates;
  try {
    const response = await fetch(RATE_URL, {
      headers: { 'User-Agent': 'Foundry-Sonar/14.0.0', Accept: 'application/json' },
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error(`FX HTTP ${response.status}`);
    const payload = await response.json();
    const rates = { USD: 1 };
    for (const [code, value] of Object.entries(payload.rates || {})) {
      if (Number.isFinite(value) && value > 0) rates[code] = value;
    }
    if (!Object.keys(rates).length) throw new Error('FX feed returned no rates');
    cache = { rates, fetchedAt: Date.now(), date: payload.date || null };
    return rates;
  } catch {
    return cache?.rates || null;
  }
}

export function normalizeCurrency(value) {
  const code = String(value || '').toUpperCase();
  return CURRENCIES.some((item) => item.code === code) ? code : '';
}

export async function displayTiers(tiers, displayCurrency) {
  const target = normalizeCurrency(displayCurrency) || 'USD';
  const needsRates = tiers.some((tier) => tier.amountCents !== null && tier.currency && tier.currency !== 'USD') || target !== 'USD';
  const rates = needsRates ? await getRates() : null;
  return tiers.map((tier) => {
    const source = normalizeCurrency(tier.currency) || '';
    const amount = tier.amountCents;
    if (amount === null) {
      return { ...tier, amountCents: null, currency: target, sourceAmountCents: null, sourceCurrency: source, converted: false, grade: 'common' };
    }
    const usdCents = source === 'USD' ? amount : convertCents(amount, source, 'USD', rates);
    const converted = convertCents(amount, source || target, target, rates);
    const usable = converted !== null && (source === target || Boolean(rates));
    return {
      ...tier,
      amountCents: usable ? converted : amount,
      currency: usable ? target : (source || target),
      sourceAmountCents: amount,
      sourceCurrency: source,
      converted: usable && source !== target,
      grade: gradeForUsdCents(usdCents ?? amount),
    };
  });
}
