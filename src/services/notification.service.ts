import apiClient from "../api/client";

const notificationService = {
  async registerExpoToken(data: {
    token: string;
    platform?: "ios" | "android" | "web";
    deviceId?: string | null;
  }) {
    const response = await apiClient.post("/notifications/expo-token", data);
    return response.data?.data || response.data;
  },

  async unregisterExpoToken(token: string) {
    const response = await apiClient.delete("/notifications/expo-token", {
      data: { token },
    });
    return response.data?.data || response.data;
  },
};

export default notificationService;
