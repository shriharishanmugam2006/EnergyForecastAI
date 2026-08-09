export const CURRENCY_CODE = 'INR';
export const CURRENCY_SYMBOL = '₹';

/**
 * Format a number into Indian Rupees (INR) format.
 * Examples:
 *   formatCurrency(29.28) -> "₹29.28"
 *   formatCurrency(1870.5) -> "₹1,870.50"
 *   formatCurrency(613.2) -> "₹613.20"
 */
export function formatCurrency(amount: number, options: { decimals?: number } = {}): string {
  if (isNaN(amount) || amount === null || amount === undefined) {
    return `${CURRENCY_SYMBOL}0.00`;
  }
  const decimals = options.decimals !== undefined ? options.decimals : 2;
  const formatted = amount.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return `${CURRENCY_SYMBOL}${formatted}`;
}

/**
 * Format a rate per kWh in Indian Rupees.
 * Example: formatUnitRate(8.6) -> "₹8.60/kWh"
 */
export function formatUnitRate(rate: number): string {
  return `${formatCurrency(rate)}/kWh`;
}
