import { Country, COUNTRIES, DEFAULT_COUNTRY } from "../constants/countries";
import { LocationData } from "../types/location.types";
import { storage } from "./storage";

const CLIENT_IP_KEY = "client_ip";

const COUNTRY_CURRENCY_BY_CODE: Record<string, string> = {
  NG: "NGN",
};

const countryCodeToFlag = (countryCode: string) =>
  countryCode
    .toUpperCase()
    .replace(/./g, (char) =>
      String.fromCodePoint(127397 + char.charCodeAt(0)),
    );

export const getCurrencyForCountryCode = (countryCode?: string | null) => {
  if (!countryCode) {
    return "USD";
  }

  return COUNTRY_CURRENCY_BY_CODE[countryCode.toUpperCase()] || "USD";
};

export const findCountryFromLocation = (
  location?: Partial<LocationData> | null,
): Country => {
  const normalizedCountry = location?.country?.trim().toLowerCase();
  const normalizedCountryCode = location?.country_code?.trim().toUpperCase();

  if (normalizedCountry) {
    const match = COUNTRIES.find(
      (country) => country.name.trim().toLowerCase() === normalizedCountry,
    );

    if (match) {
      return match;
    }
  }

  if (normalizedCountryCode) {
    const flag = countryCodeToFlag(normalizedCountryCode);
    const match = COUNTRIES.find((country) => country.flag === flag);

    if (match) {
      return match;
    }
  }

  return DEFAULT_COUNTRY;
};

export const getStoredClientIp = () => storage.getItem(CLIENT_IP_KEY);

export const ensureClientIp = async () => {
  const existingIp = await getStoredClientIp();

  if (existingIp) {
    return existingIp;
  }

  try {
    const response = await fetch("https://api.ipify.org?format=json");
    const data = (await response.json()) as { ip?: string };

    if (!data.ip) {
      return null;
    }

    await storage.setItem(CLIENT_IP_KEY, data.ip);
    return data.ip;
  } catch (error) {
    console.error("Failed to resolve client IP", error);
    return null;
  }
};
