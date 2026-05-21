import { BusinessProfile } from "../types/business.types";
import {
  asRecord,
  asString,
  asStringArray,
} from "./normalizer-helpers";

export const normalizeBusiness = (input: unknown): BusinessProfile | null => {
  const raw = asRecord(input);
  const phones = asStringArray(raw.phone);
  const mainCurrency = asString(raw.mainCurrency) || "NGN";
  const otherCurrencies = asStringArray(
    raw.otherCurrencies,
  ).map((currency) => currency.toUpperCase());
  const bannerImageUrl =
    asString(raw.bannerImageUrl) ||
    asString(raw.bannerUrl) ||
    asString(raw.imageUrl) ||
    asString(raw.logoUrl) ||
    asString(asRecord(raw.bannerImage).url) ||
    asString(asRecord(raw.banner).url);

  if (!asString(raw.id) && !asString(raw.name)) {
    return null;
  }

  return {
    id: asString(raw.id),
    name: asString(raw.name),
    email: asString(raw.email),
    address: asString(raw.address),
    country: asString(raw.country),
    phones,
    primaryPhone: phones[0] || "",
    mainCurrency: mainCurrency.toUpperCase(),
    otherCurrencies,
    bannerImageUrl: bannerImageUrl || undefined,
    description: asString(raw.description),
    isActive: raw.isActive !== false,
  };
};
