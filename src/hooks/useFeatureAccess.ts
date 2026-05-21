import { useMe, usePermissions } from '../hooks/useAuth';
import { useAuthStore } from '../stores/auth.store';

export function useFeatureAccess() {
  const storeUser = useAuthStore((state) => state.user);
  const { data: meUser } = useMe(!!storeUser);
  const user = meUser || storeUser;
  const permissionsQuery = usePermissions(!!user);
  const permissions = permissionsQuery.data;
  const isBusinessOwner = !!user?.isBusinessOwner;

  return {
    user,
    permissions,
    permissionsLoading: permissionsQuery.isLoading,
    isBusinessOwner,
    canViewInventory: isBusinessOwner || !!permissions?.inventory?.view,
    canCreateInventory: isBusinessOwner || !!permissions?.inventory?.create,
    canEditInventory: isBusinessOwner || !!permissions?.inventory?.edit,
    canDeleteInventory: isBusinessOwner || !!permissions?.inventory?.delete,
    canViewInvoices: isBusinessOwner || !!permissions?.invoices?.view,
    canCreateInvoices: isBusinessOwner || !!permissions?.invoices?.create,
    canViewMeasurements: isBusinessOwner || !!permissions?.measurements?.view,
    canCreateMeasurements: isBusinessOwner || !!permissions?.measurements?.create,
    canViewProducts: isBusinessOwner || !!permissions?.products?.view,
    canCreateProducts: isBusinessOwner || !!permissions?.products?.create,
    canEditProducts: isBusinessOwner || !!permissions?.products?.edit,
    canDeleteProducts: isBusinessOwner || !!permissions?.products?.delete,
    canManageBusiness: isBusinessOwner || !!permissions?.business?.edit,
  };
}
