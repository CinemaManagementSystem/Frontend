import { apiClient } from './apiClient';
import { AuthResponse, RegisterResponse } from '@/types/auth';

export interface LoginPayload {
  username?: string;
  email?: string;
  password: string;
}

export interface RegisterPayload {
  username: string;
  email: string;
  password: string;
}

export const authService = {
  async login(payload: LoginPayload): Promise<AuthResponse> {
    const { data } = await apiClient.post<AuthResponse>('/auth/login', payload);
    return data;
  },

  async register(payload: RegisterPayload): Promise<RegisterResponse> {
    const { data } = await apiClient.post<RegisterResponse>('/auth/register', payload);
    return data;
  },

  async logout(refreshToken?: string | null): Promise<void> {
    // Best-effort server-side token revocation; the local session is always
    // cleared afterwards by authStore.logout/logoutAsync regardless of outcome.
    await apiClient
      .post('/auth/logout', refreshToken ? { refreshToken } : undefined)
      .catch(() => undefined);
  },

  async loginWithGoogle(credential: string): Promise<AuthResponse> {
    const { data } = await apiClient.post<AuthResponse>('/auth/google', { credential });
    return data;
  },

  async sendOtp(email: string): Promise<{ message: string; email: string; devOtp?: string; expiresInSeconds: number }> {
    const { data } = await apiClient.post<{ message: string; email: string; devOtp?: string; expiresInSeconds: number }>('/auth/otp/send', { email });
    return data;
  },

  async verifyOtp(email: string, otp: string): Promise<AuthResponse> {
    const { data } = await apiClient.post<AuthResponse>('/auth/otp/verify', { email, otp });
    return data;
  },
};
