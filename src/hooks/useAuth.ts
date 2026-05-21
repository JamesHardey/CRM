import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import authService from '../services/auth.service';
import { useAuthStore } from '../stores/auth.store';
import { useCurrencyStore } from '../stores/currency.store';
import { 
  SignupRequest, 
  VerifyOtpRequest, 
  LoginRequest, 
  OnboardingRequest,
  GoogleSignInRequest,
} from '../types/auth.types';
import axios from 'axios';

export const useAuth = () => {
  const { setAuth, setUser, logout: storeLogout } = useAuthStore();
  const resetCurrency = useCurrencyStore((state) => state.resetCurrency);
  const queryClient = useQueryClient();

  const logout = async () => {
    try {
      await authService.logout();
    } catch (error) {
      if (!axios.isAxiosError(error) || error.response?.status !== 401) {
        console.error('Failed to sign out cleanly', error);
      }
    }

    await storeLogout();
    resetCurrency();
    queryClient.clear();
  };



  const loginMutation = useMutation({
    mutationFn: (data: LoginRequest) => authService.login(data),
    onSuccess: async (response) => {
      if (response.data?.token) {
        queryClient.clear();
        await setAuth(response.data.user, response.data.token);
      }
    },
  });

  const signupMutation = useMutation({
    mutationFn: (data: SignupRequest) => authService.register(data),
    onSuccess: async (response) => {
      if (response.data?.token && response.data.user) {
        queryClient.clear();
        await setAuth(response.data.user, response.data.token);
      }
    },
  });

  const verifyOtpMutation = useMutation({
    mutationFn: (data: VerifyOtpRequest) => authService.verifyOtp(data),
    onSuccess: async (response) => {
      if (response.data?.token) {
        queryClient.clear();
        await setAuth(response.data.user, response.data.token);
      }
    },
  });

  const googleSignInMutation = useMutation({
    mutationFn: (data: GoogleSignInRequest) => authService.googleSignIn(data),
    onSuccess: async (response) => {
      queryClient.clear();
      await setAuth(response.data.user, response.data.token);
    },
  });

  const resendOtpMutation = useMutation({
    mutationFn: (email: string) => authService.resendOtp(email),
  });

  const onboardMutation = useMutation({
    mutationFn: (data: OnboardingRequest) => authService.onboard(data),
    onSuccess: (response) => {
      if (response.data?.user) {
        setUser(response.data.user);
      }
    },
  });

  const deleteAccountMutation = useMutation({
    mutationFn: (password?: string) => authService.deleteAccount(password),
  });

  return {
    loginMutation,
    signupMutation,
    verifyOtpMutation,
    resendOtpMutation,
    googleSignInMutation,
    onboardMutation,
    deleteAccountMutation,
    logout,
  };
};

export const useMe = (enabled = true) => {
  const { token, setUser } = useAuthStore();

  return useQuery({
    queryKey: ['auth', 'me'],
    queryFn: async () => {
      const response = await authService.me();
      const user = response.data?.user || null;

      if (user) {
        setUser(user);
      }

      return user;
    },
    enabled: enabled && !!token,
    staleTime: 1000 * 60,
    retry: false,
  });
};

export const usePermissions = (enabled = true) => {
  const { token } = useAuthStore();

  return useQuery({
    queryKey: ["auth", "permissions"],
    queryFn: async () => {
      const response = await authService.permissions();
      return response.data?.permissions || null;
    },
    enabled: enabled && !!token,
    staleTime: 1000 * 60,
    retry: false,
  });
};
