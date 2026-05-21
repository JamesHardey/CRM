import { useQuery } from "@tanstack/react-query";
import locationService from "../services/location.service";
import { ensureClientIp, findCountryFromLocation, getCurrencyForCountryCode } from "../utils/location";

export function useViewerLocation() {
  const query = useQuery({
    queryKey: ["viewerLocation"],
    queryFn: async () => {
      const clientIp = await ensureClientIp();

      if (!clientIp) {
        return null;
      }

      const response = await locationService.getLocation(clientIp);
      const location = response.data?.location || response.location || null;
      const country = findCountryFromLocation(location);

      return {
        ip: response.data?.ip || response.ip || location?.ip || null,
        country,
        countryCode: location?.country_code || null,
        currency: getCurrencyForCountryCode(location?.country_code),
        location,
      };
    },
    staleTime: 1000 * 60 * 60,
    retry: 2,
    refetchOnWindowFocus: false,
  });

  return {
    ...query,
    detectedCountry: query.data?.country || null,
    detectedCurrency: query.data?.currency || null,
  };
}
