import { create } from "zustand";
import { DEFAULT_COUNTRY } from "../constants/countries";
import { findCountryFromLocation, getCurrencyForCountryCode } from "../utils/location";
import { storage } from "../utils/storage";
import { LocationData } from "../types/location.types";

const ONBOARDING_DRAFT_KEY = "onboarding_draft";

interface OnboardingDraft {
  businessName: string;
  country: string;
  countryCode: string;
  countryFlag: string;
  address: string;
  phoneNumber: string;
  currency: string;
  referralCode: string;
  description: string;
  bannerImageUri: string | null;
}

interface PersistedOnboardingDraft extends Omit<OnboardingDraft, "bannerImageUri"> {}

interface OnboardingState {
  draft: OnboardingDraft;
  isHydrated: boolean;
  initialize: () => Promise<void>;
  setDraft: (values: Partial<OnboardingDraft>) => Promise<void>;
  applyLocationDefaults: (location: Partial<LocationData> | null) => Promise<void>;
  resetDraft: () => Promise<void>;
}

const initialDraft: OnboardingDraft = {
  businessName: "",
  country: DEFAULT_COUNTRY.name,
  countryCode: DEFAULT_COUNTRY.code,
  countryFlag: DEFAULT_COUNTRY.flag,
  address: "",
  phoneNumber: "",
  currency: getCurrencyForCountryCode(null),
  referralCode: "",
  description: "",
  bannerImageUri: null,
};

const toPersistedDraft = (
  draft: OnboardingDraft,
): PersistedOnboardingDraft => {
  const { bannerImageUri: _bannerImageUri, ...persistedDraft } = draft;
  return persistedDraft;
};

const persistDraft = async (draft: OnboardingDraft) => {
  await storage.setItem(
    ONBOARDING_DRAFT_KEY,
    JSON.stringify(toPersistedDraft(draft)),
  );
};

export const useOnboardingStore = create<OnboardingState>((set, get) => ({
  draft: initialDraft,
  isHydrated: false,
  initialize: async () => {
    if (get().isHydrated) {
      return;
    }

    const storedDraft = await storage.getItem(ONBOARDING_DRAFT_KEY);

    if (!storedDraft) {
      set({ isHydrated: true });
      return;
    }

    try {
      const parsedDraft = JSON.parse(storedDraft) as Partial<PersistedOnboardingDraft>;
      set({
        draft: {
          ...initialDraft,
          ...parsedDraft,
          bannerImageUri: null,
        },
        isHydrated: true,
      });
    } catch (error) {
      console.error("Failed to parse onboarding draft", error);
      set({ isHydrated: true });
    }
  },
  setDraft: async (values) => {
    const nextDraft = {
      ...get().draft,
      ...values,
    };

    set({ draft: nextDraft });
    await persistDraft(nextDraft);
  },
  applyLocationDefaults: async (location) => {
    if (!location) {
      return;
    }

    const currentDraft = get().draft;
    const detectedCountry = findCountryFromLocation(location);
    const detectedCurrency = getCurrencyForCountryCode(location.country_code);
    const shouldUpdateCountry =
      !currentDraft.country ||
      (currentDraft.country === initialDraft.country &&
        currentDraft.countryCode === initialDraft.countryCode &&
        currentDraft.countryFlag === initialDraft.countryFlag);
    const shouldUpdateCurrency =
      !currentDraft.currency || currentDraft.currency === initialDraft.currency;

    if (!shouldUpdateCountry && !shouldUpdateCurrency) {
      return;
    }

    const nextDraft = {
      ...currentDraft,
      ...(shouldUpdateCountry
        ? {
            country: detectedCountry.name,
            countryCode: detectedCountry.code,
            countryFlag: detectedCountry.flag,
          }
        : {}),
      ...(shouldUpdateCurrency ? { currency: detectedCurrency } : {}),
    };

    set({ draft: nextDraft });

    const storedDraft = await storage.getItem(ONBOARDING_DRAFT_KEY);

    if (storedDraft) {
      await persistDraft(nextDraft);
    }
  },
  resetDraft: async () => {
    await storage.removeItem(ONBOARDING_DRAFT_KEY);
    set({
      draft: initialDraft,
      isHydrated: true,
    });
  },
}));
