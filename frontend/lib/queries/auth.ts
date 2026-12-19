'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/api';
import type {
  GoogleAuthRequest,
  LoginRequest,
  LogoutResponse,
  ProfileUpdateRequest,
  UserOut,
} from '@/lib/types';

export const AUTH_QUERY_KEY = ['me'] as const;

export function useMe() {
  return useQuery({
    queryKey: AUTH_QUERY_KEY,
    queryFn: () => api.get<UserOut>('/me'),
    staleTime: 60 * 1000,
    retry: false,
  });
}

export function useLogin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: LoginRequest) => api.post<UserOut>('/auth/login', body),
    onSuccess: (user) => {
      qc.setQueryData(AUTH_QUERY_KEY, user);
    },
  });
}

export function useGoogleAuth() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: GoogleAuthRequest) => api.post<UserOut>('/auth/google', body),
    onSuccess: (user) => {
      qc.setQueryData(AUTH_QUERY_KEY, user);
    },
  });
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: ProfileUpdateRequest) => api.patch<UserOut>('/me', body),
    onSuccess: (user) => {
      qc.setQueryData(AUTH_QUERY_KEY, user);
    },
  });
}

export function useLogout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.post<LogoutResponse>('/auth/logout'),
    onSuccess: () => {
      qc.clear();
    },
  });
}
