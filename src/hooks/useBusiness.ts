import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import businessService from "../services/business.service";
import { useAuthStore } from "../stores/auth.store";
import { normalizeBusiness } from "../utils/domain-normalizers";

export function useBusiness(id?: string | null) {
  const user = useAuthStore((state) => state.user);
  return useQuery({
    queryKey: ["business", id || "current"],
    queryFn: async () => {
      const res: any = await businessService.getOne(id || undefined);
      return normalizeBusiness(res?.data?.business || res?.business || res);
    },
    enabled: !!id || !!user?.businessId,
    staleTime: 0,
  });
}

export function useUpdateBusiness() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ data }: { data: Record<string, unknown> }) =>
      businessService.update(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["business"] });
      queryClient.invalidateQueries({ queryKey: ["businessProfile"] });
    },
  });
}
