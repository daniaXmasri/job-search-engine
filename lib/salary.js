
const MULTIPLIERS = {
  HOURLY: 2080, 
  WEEKLY: 52,
  BIWEEKLY: 26,
  MONTHLY: 12,
  YEARLY: 1,
};

const MIN_ANNUAL = 10_000;
const MAX_ANNUAL = 1_000_000;

function isRealistic(annual) {
  return annual >= MIN_ANNUAL && annual <= MAX_ANNUAL;
}

function guessFromAmount(value, payPeriod) {
  if (value < 100) return value * MULTIPLIERS.HOURLY;               // 35 ⟵ بالساعة
  if (value < 1_000) return payPeriod === "YEARLY" ? value * 1000 : null; // 180 ⟵ 180k
  if (value < 10_000) return value * MULTIPLIERS.MONTHLY;           // 7,114 ⟵ شهري
  return value;                                                     // 275,000 ⟵ سنوي
}

export function toAnnual(amount, payPeriod) {
  const value = parseFloat(amount);
  if (Number.isNaN(value) || value <= 0) return null;

  const multiplier = MULTIPLIERS[payPeriod];
  if (!multiplier) return null;

  let annual = value * multiplier;

  if (!isRealistic(annual)) {
    annual = guessFromAmount(value, payPeriod);
  }

  if (annual === null || !isRealistic(annual)) return null;

  return Math.round(annual);
}