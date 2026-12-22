export const INCOME_CATEGORIES = [
  'Salary',
  'Freelance',
  'Investments',
  'Business',
  'Bonus',
  'Rental',
  'Gifts',
  'Other',
];

export const EXPENSE_CATEGORIES = [
  'Food',
  'Shopping',
  'Travel',
  'Education',
  'Bills',
  'Entertainment',
  'Health',
  'Housing',
  'Transport',
  'Other',
];

export const PAYMENT_METHODS = [
  'Bank Transfer',
  'Credit Card',
  'Debit Card',
  'Cash',
  'UPI / Wallet',
  'Other',
];

export const SUPPORTED_CURRENCIES = ['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD', 'JPY'];

export const CURRENCY_SYMBOLS = {
  INR: '₹',
  USD: '$',
  EUR: '€',
  GBP: '£',
  CAD: 'CA$',
  AUD: 'A$',
  JPY: '¥',
};

export function formatMoney(amount, currency = 'INR', { ascii = false } = {}) {
  const symbol = ascii && currency === 'INR' ? 'INR ' : CURRENCY_SYMBOLS[currency] || '₹';
  const num = Number(amount || 0);
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  const formatted = Math.abs(num).toLocaleString(locale, {
    minimumFractionDigits: currency === 'JPY' ? 0 : 2,
    maximumFractionDigits: currency === 'JPY' ? 0 : 2,
  });
  return `${num < 0 ? '-' : ''}${symbol}${formatted}`;
}
