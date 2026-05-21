import { ProductItem, ProductPrice } from "../types/product.types";
import { formatCurrencyAmount, getCurrencySymbol } from "./currency";
import { formatProductPriceRange, getOrderedProductPrices } from "./product-pricing";

export type ProductFabricOption = { name: string; cost: number; currency?: string };

export const getFabricKey = (fabric: ProductFabricOption) =>
  `${fabric.name}::${String(fabric.currency || "").toUpperCase()}`;

export const getFabricsForCurrency = (
  product: ProductItem,
  currency?: string | null,
) => {
  const selectedCurrency = String(currency || "").toUpperCase();

  return product.fabricTypes.filter((fabric) => {
    const fabricCurrency = String(fabric.currency || "").toUpperCase();
    return !selectedCurrency || !fabricCurrency || fabricCurrency === selectedCurrency;
  });
};

export const getProductLookupPrices = (
  product: ProductItem,
  preferredCurrency?: string | null,
) => getOrderedProductPrices(product, preferredCurrency);

export const formatLookupCurrency = (currency?: string | null) =>
  getCurrencySymbol(currency || "NGN");

export const formatLookupPrice = (price: ProductPrice) =>
  `${formatLookupCurrency(price.currency)}${formatProductPriceRange(price)}`;

export const formatLookupMoney = (amount: number, currency?: string | null) =>
  formatCurrencyAmount(amount, currency || "NGN");

export const getPriceAmount = (price?: ProductPrice | null) =>
  Number(price?.lowPrice || price?.highPrice || 0);

export const findPriceByCurrency = (
  product: ProductItem,
  currency?: string | null,
) => {
  const selectedCurrency = String(currency || "").toUpperCase();
  return getOrderedProductPrices(product, selectedCurrency).find(
    (price) => price.currency === selectedCurrency,
  );
};
