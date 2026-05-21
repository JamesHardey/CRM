export interface BusinessProfile {
  id: string;
  name: string;
  email: string;
  address: string;
  country: string;
  phones: string[];
  primaryPhone: string;
  mainCurrency: string;
  otherCurrencies: string[];
  bannerImageUrl?: string;
  description: string;
  isActive: boolean;
}
