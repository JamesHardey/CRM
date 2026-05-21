import { ProductItem } from "../types/domain.types";
import { formatNumericInput, parseNumericInput } from "./number-input";

export interface ProductDraftPrice {
  currency: string;
  amount: string;
}

export interface ProductDraftValues {
  name: string;
  description: string;
  prices: ProductDraftPrice[];
  productType: "Ready-to-wear" | "Custom design";
  sizes: string[];
  colors: string[];
  designs: string[];
  fabric: string;
  status: "Live" | "Draft";
}

export const getProductFormError = (
  step: number,
  values: ProductDraftValues,
): string | null => {
  if (step === 1 && !values.name.trim()) {
    return "Product name is required.";
  }

  if (step === 2) {
    const validPrices = values.prices.filter((price) => price.amount.trim());

    if (validPrices.length === 0) {
      return "Enter at least one product price.";
    }

    const hasInvalidPrice = validPrices.some((price) => {
      const amount = parseNumericInput(price.amount);
      return !Number.isFinite(amount) || amount <= 0;
    });

    if (hasInvalidPrice) {
      return "Enter valid prices for the selected currencies.";
    }

    if (values.productType === "Ready-to-wear" && values.sizes.length === 0) {
      return "Select at least one available size.";
    }

    if (values.productType === "Custom design" && !values.fabric.trim()) {
      return "Fabric type is required for custom designs.";
    }
  }

  return null;
};

export const buildProductPayload = (values: ProductDraftValues) => {
  const prices = values.prices
    .filter((price) => price.amount.trim())
    .map((price) => {
      const amount = parseNumericInput(price.amount);
      return {
        currency: price.currency,
        lowPrice: Number.isFinite(amount) ? amount : 0,
        highPrice: Number.isFinite(amount) ? amount : 0,
      };
    })
    .filter((price) => price.lowPrice > 0);
  const fabricName = values.fabric.trim();

  return {
    name: values.name.trim(),
    description: values.description.trim() || undefined,
    productType:
      values.productType === "Custom design" ? "CUSTOM_DESIGN" : "READY_TO_WEAR",
    sizes: values.productType === "Ready-to-wear" ? values.sizes : [],
    prices,
    isActive: values.status === "Live",
    availableColors: values.colors,
    availableDesigns: values.designs,
    fabricTypes:
      values.productType === "Custom design" && fabricName
        ? prices.map((price) => ({
            name: fabricName,
            cost: price.lowPrice,
            currency: price.currency,
          }))
        : [],
  };
};

export const getProductDraftFromItem = (
  product: ProductItem,
): ProductDraftValues => ({
  name: product.name,
  description: product.description,
  prices:
    product.prices.length > 0
      ? product.prices.map((price) => ({
          currency: price.currency,
          amount: price.lowPrice ? formatNumericInput(String(price.lowPrice)) : "",
        }))
      : [],
  productType: product.typeLabel,
  sizes: product.availableSizes,
  colors: product.availableColors,
  designs: product.availableDesigns,
  fabric: product.fabricTypes[0]?.name || "",
  status: product.isActive ? "Live" : "Draft",
});
