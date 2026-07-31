// ============================================================
//  认证 API
//  ============================================================

import client from './client';
import type { AuthResponse, LoginRequest, RegisterRequest } from '../../../shared/types';

export async function login(data: LoginRequest): Promise<AuthResponse> {
  const res = await client.post<AuthResponse>('/auth/login', data);
  return res.data;
}

export async function register(data: RegisterRequest): Promise<AuthResponse> {
  const res = await client.post<AuthResponse>('/auth/register', data);
  return res.data;
}

export async function getProfile(): Promise<AuthResponse['user']> {
  const res = await client.get<{ user: AuthResponse['user'] }>('/auth/profile');
  return res.data.user;
}