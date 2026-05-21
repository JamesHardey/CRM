export const ALL_CURRENCIES: Record<string, { name: string; symbol: string }> = {
  NGN: { name: "Nigerian Naira", symbol: "₦" },
  USD: { name: "US Dollar", symbol: "$" },
  GBP: { name: "British Pound", symbol: "£" },
};

export const getCurrencySymbol = (currency?: string | null) => {
  const code = (currency || "").toUpperCase();
  return ALL_CURRENCIES[code]?.symbol || code || "";
};

export const getAvailableCurrencies = (business: any) => {
  if (!business) return [];
  const main = business.mainCurrency || 'NGN';
  const others = business.otherCurrencies || [];
  
  const codes = [main, ...others.filter((c: string) => c !== main)];
  
  return codes.map(code => ({
    code,
    name: ALL_CURRENCIES[code]?.name || code,
    symbol: ALL_CURRENCIES[code]?.symbol || code,
  }));
};

export const formatCurrencyAmount = (
  amount: number,
  currency?: string | null,
  options?: { fallbackToCode?: boolean },
) => {
  const code = (currency || "").toUpperCase();
  const symbol = getCurrencySymbol(code);
  const value = Number.isFinite(amount) ? amount.toLocaleString() : "0";

  if (!symbol) {
    return value;
  }

  if (symbol === code && options?.fallbackToCode !== false) {
    return `${code} ${value}`;
  }

  return `${symbol}${value}`;
};
