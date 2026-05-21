import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import teamService from "../services/team.service";
import type { TeamInvitePayload, TeamRolePayload } from "../types/team.types";

export const useRoles = (page = 1, limit = 100, enabled = true) =>
  useQuery({
    queryKey: ["team", "roles", page, limit],
    queryFn: () => teamService.getRoles(page, limit),
    enabled,
  });

export const useStaff = (page = 1, limit = 100, enabled = true) =>
  useQuery({
    queryKey: ["team", "staff", page, limit],
    queryFn: () => teamService.getStaff(page, limit),
    enabled,
  });

export const useInvitations = (page = 1, limit = 100, enabled = true) =>
  useQuery({
    queryKey: ["team", "invitations", page, limit],
    queryFn: () => teamService.getInvitations(page, limit),
    enabled,
  });

export const useCreateRole = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: TeamRolePayload) => teamService.createRole(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["team", "roles"] });
    },
  });
};

export const useUpdateRole = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      roleId,
      payload,
    }: {
      roleId: string;
      payload: Partial<TeamRolePayload>;
    }) => teamService.updateRole(roleId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["team", "roles"] });
    },
  });
};

export const useDeleteRole = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (roleId: string) => teamService.deleteRole(roleId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["team", "roles"] });
      queryClient.invalidateQueries({ queryKey: ["team", "staff"] });
    },
  });
};

export const useInviteStaff = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: TeamInvitePayload) => teamService.inviteStaff(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["team", "invitations"] });
      queryClient.invalidateQueries({ queryKey: ["subscriptionStatus"] });
    },
  });
};

export const useRevokeInvitation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (invitationId: string) => teamService.revokeInvitation(invitationId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["team", "invitations"] });
      queryClient.invalidateQueries({ queryKey: ["subscriptionStatus"] });
    },
  });
};

export const useRemoveStaff = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (staffId: string) => teamService.removeStaff(staffId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["team", "staff"] });
      queryClient.invalidateQueries({ queryKey: ["subscriptionStatus"] });
    },
  });
};

export const useSuspendStaff = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (staffId: string) => teamService.suspendStaff(staffId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["team", "staff"] });
    },
  });
};

export const useActivateStaff = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (staffId: string) => teamService.activateStaff(staffId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["team", "staff"] });
    },
  });
};

export const useUpdateStaffRole = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ staffId, roleId }: { staffId: string; roleId: string }) =>
      teamService.updateStaffRole(staffId, roleId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["team", "staff"] });
    },
  });
};
