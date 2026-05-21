import { ProductItem, ProductPrice } from "../types/product.types";

export interface ResolvedProductPrice {
  currency: string;
  amount: number;
  isFallback: boolean;
}

const derivePricesFromFabrics = (product: ProductItem): ProductPrice[] => {
  const grouped = product.fabricTypes.reduce<Map<string, ProductPrice>>(
    (acc, fabric) => {
      const currency = String(fabric.currency || "").toUpperCase();
      const cost = Number(fabric.cost || 0);

      if (!currency || !Number.isFinite(cost) || cost <= 0) {
        return acc;
      }

      const existing = acc.get(currency);
      if (!existing) {
        acc.set(currency, { currency, lowPrice: cost, highPrice: cost });
        return acc;
      }

      existing.lowPrice = Math.min(existing.lowPrice, cost);
      existing.highPrice = Math.max(existing.highPrice, cost);
      return acc;
    },
    new Map(),
  );

  return Array.from(grouped.values());
};

const normalizePrices = (product: ProductItem): ProductPrice[] => {
  const fabricPrices = derivePricesFromFabrics(product);
  const savedPrices = Array.isArray(product.prices)
    ? product.prices.filter((price) => {
        const lowPrice = Number(price.lowPrice);
        const highPrice = Number(price.highPrice ?? price.lowPrice);

        return (
          Boolean(price.currency) &&
          Number.isFinite(lowPrice) &&
          Number.isFinite(highPrice) &&
          lowPrice > 0 &&
          highPrice > 0
        );
      })
    : [];

  if (product.typeLabel === "Custom design" && fabricPrices.length > 0) {
    return fabricPrices;
  }

  if (savedPrices.length > 0) {
    return savedPrices;
  }

  if (fabricPrices.length > 0) {
    return fabricPrices;
  }

  return [];
};

export const getOrderedProductPrices = (
  product: ProductItem,
  preferredCurrency?: string | null,
) => {
  const prices = normalizePrices(product);

  return [...prices].sort((a, b) => {
    if (preferredCurrency) {
      if (a.currency === preferredCurrency) return -1;
      if (b.currency === preferredCurrency) return 1;
    }
    return a.currency.localeCompare(b.currency);
  });
};

export const getVisibleProductPrices = (
  product: ProductItem,
  preferredCurrency?: string | null,
  limit = 3,
) => {
  const ordered = getOrderedProductPrices(product, preferredCurrency);

  return {
    prices: ordered.slice(0, limit),
    remainingCount: Math.max(ordered.length - limit, 0),
    totalCount: ordered.length,
  };
};

export const formatProductPriceRange = (price: ProductPrice) => {
  const lowPrice = Number(price.lowPrice || 0);
  const highPrice = Number(price.highPrice || price.lowPrice || 0);

  if (highPrice > lowPrice) {
    return `${lowPrice.toLocaleString()} - ${highPrice.toLocaleString()}`;
  }

  return (lowPrice || highPrice || 0).toLocaleString();
};

export const getResolvedProductPrice = (
  product: ProductItem,
  preferredCurrency?: string | null,
  fallbackCurrency?: string | null,
): ResolvedProductPrice => {
  const prices = getOrderedProductPrices(product, preferredCurrency);

  const preferred =
    (preferredCurrency &&
      prices.find((price) => price.currency === preferredCurrency)) ||
    (fallbackCurrency &&
      prices.find((price) => price.currency === fallbackCurrency)) ||
    prices[0];

  if (preferred) {
    return {
      currency: preferred.currency,
      amount: preferred.lowPrice || preferred.highPrice || 0,
      isFallback: Boolean(preferredCurrency && preferred.currency !== preferredCurrency),
    };
  }

  return {
    currency: preferredCurrency || fallbackCurrency || "NGN",
    amount: 0,
    isFallback: false,
  };
};
