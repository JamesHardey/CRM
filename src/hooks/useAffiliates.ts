import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { affiliateService } from "../services/affiliate.service";
import authService from "../services/auth.service";
import { useAuthStore } from "../stores/auth.store";
import { Alert } from "react-native";

export const useAffiliates = (userAffiliateStatus?: string | null) => {
  const queryClient = useQueryClient();
  const setUser = useAuthStore((state) => state.setUser);

  // Refresh user data periodically to check affiliate status
  useQuery({
    queryKey: ["refreshUserAffiliateStatus"],
    queryFn: async () => {
      try {
        const response = await authService.me();
        if (response.data?.user) {
          setUser(response.data.user);
        }
        return response.data?.user;
      } catch (error) {
        console.error("Failed to refresh user affiliate status", error);
        return null;
      }
    },
    staleTime: 1000 * 30,
  });

  const applyMutation = useMutation({
    mutationFn: async () => {
      await affiliateService.apply();
      const response = await authService.me();
      return response.data?.user;
    },
    onSuccess: (freshUser) => {
      if (freshUser) {
        setUser(freshUser);
      }
      Alert.alert("Success", "Affiliate program activated successfully!");
      queryClient.invalidateQueries({ queryKey: ["user"] });
    },
    onError: (error: any) => {
      Alert.alert("Error", error.message || "Failed to submit application");
    },
  });

  const getReferralsQuery = (page: number) =>
    useQuery({
      queryKey: ["affiliates", "referrals", page],
      queryFn: () => affiliateService.getReferrals(page),
      enabled:
        userAffiliateStatus === "accepted" || userAffiliateStatus === "partner",
      staleTime: 1000 * 60,
    });

  return {
    applyMutation,
    getReferralsQuery,
  };
};

export const useValidateReferralCode = () => {
  return useMutation({
    mutationFn: async (code: string) => {
      const res = await affiliateService.validate(code);
      if (!res.valid && !res.isValid) {
        throw new Error("Invalid referral code");
      }
      return res.referrer?.id || res.referrerId || code;
    },
  });
};
