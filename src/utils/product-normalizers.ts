import {
  ProductItem,
  ProductMedia,
  ProductPrice,
} from "../types/product.types";
import {
  asNumber,
  asRecord,
  asString,
  asStringArray,
} from "./normalizer-helpers";

const normalizeMedia = (value: unknown): ProductMedia[] => {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item) => {
      const media = asRecord(item);
      const url = asString(media.url);
      const mimeType = asString(media.mimeType);

      if (!url) {
        return null;
      }

      return {
        id: asString(media.id) || undefined,
        url,
        mimeType,
        fileName: asString(media.fileName),
      };
    })
    .filter((item): item is Exclude<typeof item, null> => item !== null);
};

const normalizeFabricTypes = (
  value: unknown,
): Array<{ name: string; cost: number; currency?: string }> => {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item) => {
      if (typeof item === "string") {
        const name = item.trim();
        return name ? { name, cost: 0 } : null;
      }

      const fabric = asRecord(item);
      const name = asString(fabric.name);

      if (!name) {
        return null;
      }

      const currency = asString(fabric.currency).toUpperCase();

      return {
        name,
        cost: asNumber(fabric.cost ?? fabric.price),
        ...(currency ? { currency } : {}),
      };
    })
    .filter((item): item is { name: string; cost: number; currency?: string } => item !== null);
};

const normalizePrices = (value: unknown): ProductPrice[] => {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item) => {
      const price = asRecord(item);
      const currency = asString(price.currency).toUpperCase();

      const lowPrice = asNumber(price.lowPrice);
      const highPrice = asNumber(price.highPrice ?? price.lowPrice);

      if (!currency || lowPrice <= 0 || highPrice <= 0) {
        return null;
      }

      return {
        currency,
        lowPrice: Math.min(lowPrice, highPrice),
        highPrice: Math.max(lowPrice, highPrice),
      };
    })
    .filter((item): item is ProductPrice => item !== null);
};

const derivePricesFromFabrics = (
  fabrics: Array<{ name: string; cost: number; currency?: string }>,
): ProductPrice[] => {
  const grouped = fabrics.reduce<Map<string, ProductPrice>>((acc, fabric) => {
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
  }, new Map());

  return Array.from(grouped.values());
};

export const normalizeProduct = (input: unknown): ProductItem | null => {
  const raw = asRecord(input);
  const options = asRecord(raw.options);
  const media = normalizeMedia(raw.documents);
  const imageUrls = media
    .filter((item) => item.mimeType.startsWith("image/"))
    .map((item) => item.url);
  const videoUrl =
    media.find((item) => item.mimeType.startsWith("video/"))?.url ||
    asString(raw.videoUrl) ||
    null;
  const rawProductType = asString(raw.productType);
  const rawSizes = asStringArray(raw.sizes);
  const availableDesigns = asStringArray(options.availableDesigns);
  const availableColors = asStringArray(options.availableColors);
  const fabricTypes = normalizeFabricTypes(options.fabricTypes);
  const savedPrices = normalizePrices(raw.prices);
  const fabricPrices = derivePricesFromFabrics(fabricTypes);
  const typeLabel =
    rawProductType === "CUSTOM_DESIGN" ? "Custom design" : "Ready-to-wear";
  const availableSizes = rawSizes;
  const prices =
    typeLabel === "Custom design" && fabricPrices.length > 0
      ? fabricPrices
      : savedPrices.length > 0
        ? savedPrices
        : fabricPrices;

  if (!asString(raw.id) && !asString(raw.name)) {
    return null;
  }

  return {
    id: asString(raw.id),
    name: asString(raw.name),
    description: asString(raw.description),
    prices,
    isActive: raw.isActive !== false,
    statusLabel: raw.isActive === false ? "Draft" : "Live",
    typeLabel,
    availableSizes,
    availableDesigns,
    availableColors,
    fabricTypes,
    imageUrls,
    videoUrl,
    media,
    createdAt: asString(raw.createdAt) || undefined,
    updatedAt: asString(raw.updatedAt) || undefined,
  };
};
