import apiClient, { SKIP_AUTH_REDIRECT_HEADER } from "../api/client";
import { LocationResponse } from "../types/location.types";

const locationService = {
  async getLocation(ip?: string | null): Promise<LocationResponse> {
    const response = await apiClient.get<LocationResponse>("/location", {
      headers: {
        [SKIP_AUTH_REDIRECT_HEADER]: "true",
      },
      params: ip ? { ip } : undefined,
    });

    return response.data;
  },
};

export default locationService;
