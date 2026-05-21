import apiClient, { SKIP_AUTH_REDIRECT_HEADER } from '../api/client';
import { 
  SignupRequest, 
  VerifyOtpRequest, 
  AuthResponse,
  LoginRequest,
  OnboardingRequest,
  BetterAuthSignInResponse,
  GoogleSignInRequest,
  NormalizedAuthResult,
} from '../types/auth.types';
import bannerService from './banner.service';
import { getBannerUploadPayload } from '../utils/banner-media';

const normalizeAuthResponse = (
  response: AuthResponse | BetterAuthSignInResponse,
  fallbackMessage: string,
): NormalizedAuthResult => {
  if ('redirect' in response) {
    return {
      message: fallbackMessage,
      data: {
        user: response.user,
        token: response.token,
      },
    };
  }

  const user = response.data?.user;
  const token = response.data?.token;

  if (!user || !token) {
    throw new Error('Authentication response is missing required session data.');
  }

  return {
    message: response.message || fallbackMessage,
    data: {
      user,
      token,
      business: response.data?.business,
    },
  };
};

const authService = {
  async register(data: SignupRequest): Promise<AuthResponse> {
    const response = await apiClient.post<AuthResponse>('/auth/signup/mobile', data, {
      headers: {
        [SKIP_AUTH_REDIRECT_HEADER]: 'true',
      },
    });
    return response.data;
  },

  async verifyOtp(data: VerifyOtpRequest): Promise<NormalizedAuthResult> {
    const response = await apiClient.post<AuthResponse>('/auth/verify-otp', data, {
      headers: {
        [SKIP_AUTH_REDIRECT_HEADER]: 'true',
      },
    });
    return normalizeAuthResponse(response.data, 'Email verified successfully');
  },

  async resendOtp(email: string): Promise<AuthResponse> {
    const response = await apiClient.post<AuthResponse>(
      '/auth/resend-otp',
      { email },
      {
        headers: {
          [SKIP_AUTH_REDIRECT_HEADER]: 'true',
        },
      },
    );
    return response.data;
  },

  async login(data: LoginRequest): Promise<NormalizedAuthResult> {
    const response = await apiClient.post<AuthResponse>(
      '/auth/login/mobile',
      data,
      {
        headers: {
          [SKIP_AUTH_REDIRECT_HEADER]: 'true',
        },
      },
    );
    return normalizeAuthResponse(response.data, 'Login successful');
  },

  async googleSignIn(data: GoogleSignInRequest): Promise<NormalizedAuthResult> {
    const response = await apiClient.post<BetterAuthSignInResponse>(
      '/auth/sign-in/social/mobile',
      {
        idToken: data.idToken,
        accessToken: data.accessToken,
        clientId: data.clientId,
        platform: data.platform,
      },
      {
        headers: {
          [SKIP_AUTH_REDIRECT_HEADER]: 'true',
        },
      },
    );

    return normalizeAuthResponse(response.data, 'Login successful');
  },

  async onboard(data: OnboardingRequest): Promise<AuthResponse> {
    if (!data.bannerImageUri) {
      const response = await apiClient.post<AuthResponse>("/auth/onboard", data);
      return response.data;
    }

    const { fileBlob, fileName, mimeType } = await getBannerUploadPayload(
      data.bannerImageUri,
    );
    const uploadTarget = await bannerService.getPresignedUrl({
      fileName,
      fileType: mimeType,
      fileSize: fileBlob.size,
    });

    const uploadResponse = await fetch(uploadTarget.url, {
      method: "PUT",
      headers: {
        "Content-Type": mimeType,
      },
      body: fileBlob,
    });

    if (!uploadResponse.ok) {
      throw new Error("Failed to upload banner image.");
    }

    const response = await apiClient.post<AuthResponse>(
      "/auth/onboard",
      {
        ...data,
        bannerImageUrl: uploadTarget.publicUrl,
        bannerImageUri: undefined,
      },
    );
    return response.data;
  },

  async me(): Promise<AuthResponse> {
    const response = await apiClient.get<AuthResponse>('/auth/me');
    return response.data;
  },

  async permissions(): Promise<{ message?: string; data?: { permissions?: Record<string, any> | null } }> {
    const response = await apiClient.get('/auth/permissions');
    return response.data;
  },

  async logout(): Promise<void> {
    await apiClient.post(
      '/auth/logout',
      {},
      {
        headers: {
          [SKIP_AUTH_REDIRECT_HEADER]: 'true',
        },
      },
    );
  },

  async deleteAccount(password?: string): Promise<AuthResponse> {
    const response = await apiClient.post<AuthResponse>(
      '/auth/delete-account',
      password ? { password } : {},
      {
        headers: {
          [SKIP_AUTH_REDIRECT_HEADER]: 'true',
        },
      },
    );
    return response.data;
  },
};


export default authService;
