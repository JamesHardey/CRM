export interface LocationData {
  ip: string;
  country: string;
  country_code: string;
  city: string;
  region: string;
}

export interface LocationResponse {
  message: string;
  data?: {
    ip?: string | null;
    location?: LocationData | null;
  } | null;
  location?: LocationData | null;
  ip?: string | null;
}
