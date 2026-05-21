import { useEffect } from "react";
import { useBusiness } from "../hooks/useBusiness";
import { useAuthStore } from "../stores/auth.store";
import { useCurrencyStore } from "../stores/currency.store";

export function CurrencyInitializer() {
  const user = useAuthStore((state) => state.user);
  const { data: business } = useBusiness();
  const currentCurrency = useCurrencyStore((state) => state.currentCurrency);
  const setCurrency = useCurrencyStore((state) => state.setCurrency);
  const resetCurrency = useCurrencyStore((state) => state.resetCurrency);

  useEffect(() => {
    if (!user) {
      resetCurrency();
      return;
    }

    if (!business?.mainCurrency) {
      return;
    }

    const allowedCurrencies = new Set(
      [business.mainCurrency, ...(business.otherCurrencies || [])]
        .filter(Boolean)
        .map((currency) => currency.toUpperCase()),
    );

    if (!currentCurrency || !allowedCurrencies.has(currentCurrency.toUpperCase())) {
      setCurrency(business.mainCurrency.toUpperCase());
    }
  }, [business?.mainCurrency, business?.otherCurrencies, currentCurrency, resetCurrency, setCurrency, user]);

  return null;
}
