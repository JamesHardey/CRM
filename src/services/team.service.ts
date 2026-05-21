import apiClient from "../api/client";
import type {
  TeamInvitePayload,
  TeamInvitationsResponse,
  TeamRole,
  TeamRolePayload,
  TeamRolesResponse,
  TeamStaffResponse,
} from "../types/team.types";

const unwrapData = <T>(payload: any): T => (payload?.data ?? payload) as T;

const teamService = {
  async getRoles(page = 1, limit = 100): Promise<TeamRolesResponse> {
    const response = await apiClient.get(`/team/roles?page=${page}&limit=${limit}`);
    return unwrapData<TeamRolesResponse>(response.data);
  },

  async getStaff(page = 1, limit = 100): Promise<TeamStaffResponse> {
    const response = await apiClient.get(`/team/staff?page=${page}&limit=${limit}`);
    return unwrapData<TeamStaffResponse>(response.data);
  },

  async getInvitations(page = 1, limit = 100): Promise<TeamInvitationsResponse> {
    const response = await apiClient.get(`/team/invitations?page=${page}&limit=${limit}`);
    return unwrapData<TeamInvitationsResponse>(response.data);
  },

  async createRole(payload: TeamRolePayload): Promise<TeamRole> {
    const response = await apiClient.post("/team/roles", payload);
    return unwrapData<TeamRole>(response.data);
  },

  async updateRole(roleId: string, payload: Partial<TeamRolePayload>): Promise<TeamRole> {
    const response = await apiClient.patch(`/team/roles/${roleId}`, payload);
    return unwrapData<TeamRole>(response.data);
  },

  async deleteRole(roleId: string): Promise<void> {
    await apiClient.delete(`/team/roles/${roleId}`);
  },

  async inviteStaff(payload: TeamInvitePayload): Promise<void> {
    await apiClient.post("/team/invite", payload);
  },

  async revokeInvitation(invitationId: string): Promise<void> {
    await apiClient.delete(`/team/invitations/${invitationId}`);
  },

  async removeStaff(staffId: string): Promise<void> {
    await apiClient.delete(`/team/staff/${staffId}`);
  },

  async suspendStaff(staffId: string): Promise<void> {
    await apiClient.patch(`/team/staff/${staffId}/suspend`, {});
  },

  async activateStaff(staffId: string): Promise<void> {
    await apiClient.patch(`/team/staff/${staffId}/activate`, {});
  },

  async updateStaffRole(staffId: string, roleId: string): Promise<void> {
    await apiClient.patch(`/team/staff/${staffId}/role`, { roleId });
  },
};

export default teamService;
