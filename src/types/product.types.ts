export interface ProductPrice {
  currency: string;
  lowPrice: number;
  highPrice: number;
}

export interface ProductMedia {
  id?: string;
  url: string;
  mimeType: string;
  fileName: string;
}

export interface ProductUploadMediaInput {
  url: string;
  mimeType: string;
  fileName: string;
}

export interface ProductItem {
  id: string;
  name: string;
  description: string;
  prices: ProductPrice[];
  isActive: boolean;
  statusLabel: "Live" | "Draft";
  typeLabel: "Ready-to-wear" | "Custom design";
  availableSizes: string[];
  availableDesigns: string[];
  availableColors: string[];
  fabricTypes: Array<{ name: string; cost: number; currency?: string }>;
  imageUrls: string[];
  videoUrl: string | null;
  media: ProductMedia[];
  createdAt?: string;
  updatedAt?: string;
}
