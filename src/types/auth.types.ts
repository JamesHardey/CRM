export interface User {
  id: string;
  email: string;
  name: string;
  image?: string;
  isOnboarded: boolean;
  emailVerified: boolean;
  isActive: boolean;
  role: string;
  businessId?: string;
  affiliateStatus?: string | null;
  referralCode?: string | null;
  socialUser?: boolean;
  isBusinessOwner?: boolean;
  roleId?: string | null;
  businessName?: string | null;
  address?: string | null;
  country?: string | null;
  phone?: string[] | string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Business {
  id: string;
  name: string;
  ownerId: string;
  email: string;
  isActive: boolean;
  mainCurrency: string;
  otherCurrencies?: string[];
  address?: string;
  country?: string;
  phone?: string[];
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  message: string;
  data: {
    user?: User;
    token?: string;
    business?: Business;
    nextStep?: 'verify_email' | 'complete_onboarding';
  } | null;
}

export interface BetterAuthSignInResponse {
  redirect: boolean;
  token: string;
  url?: string;
  user: User;
}

export interface GoogleSignInRequest {
  idToken: string;
  accessToken?: string;
  clientId?: string;
  platform?: 'ios' | 'android' | 'web';
}

export interface NormalizedAuthResult {
  message: string;
  data: {
    user: User;
    token: string;
    business?: Business;
  };
}

export interface LoginRequest {
  email: string;
  password?: string;
  idToken?: string; // For Google Sign-In
}

export interface OnboardingRequest {
  businessName?: string;
  country?: string;
  address?: string;
  phone?: string;
  currency?: string;
  description?: string;
  services?: string[];
  referralCode?: string;
  bannerImageUri?: string | null;
  bannerImageUrl?: string | null;
}

export interface SignupRequest {

  name: string;
  email: string;
  password: string;
  referralCode?: string;
}

export interface VerifyOtpRequest {
  email: string;
  otp: string;
}
