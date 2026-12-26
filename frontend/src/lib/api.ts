/** Typed same-origin client for the storefront REST API. */

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? '/api/v1';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export interface PublicUser {
  id: string;
  email: string;
  name: string;
  role: 'USER' | 'ADMIN';
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  user: PublicUser;
  token: string;
  expiresAt: string;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface ProfileInput {
  name?: string;
  email?: string;
}

export interface HealthResponse {
  status: string;
  service: string;
  version?: string;
  uptimeSeconds?: number;
  timestamp: string;
}

export interface DbHealthResponse {
  status: string;
  database: string;
  timestamp: string;
}

export async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('content-type')) headers.set('content-type', 'application/json');

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers,
      credentials: 'same-origin',
    });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'Unable to reach the store API');
  }

  const text = await response.text();
  let payload: unknown = null;
  if (text) {
    try {
      payload = JSON.parse(text) as unknown;
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    const error = (payload as { error?: { code?: string; message?: string } } | null)?.error;
    throw new ApiError(
      response.status,
      error?.code ?? 'REQUEST_ERROR',
      error?.message ?? `Request failed with HTTP ${response.status}`,
    );
  }

  if (response.status === 204) return undefined as T;
  return payload as T;
}

export function authHeaders(token: string): HeadersInit {
  return { authorization: `Bearer ${token}` };
}

export function getBackendHealth(): Promise<HealthResponse> {
  return request<HealthResponse>('/health', { cache: 'no-store' });
}

export function getDatabaseHealth(): Promise<DbHealthResponse> {
  return request<DbHealthResponse>('/health/db', { cache: 'no-store' });
}

export function register(input: RegisterInput): Promise<AuthResponse> {
  return request<AuthResponse>('/auth/register', { method: 'POST', body: JSON.stringify(input) });
}

export function login(input: LoginInput): Promise<AuthResponse> {
  return request<AuthResponse>('/auth/login', { method: 'POST', body: JSON.stringify(input) });
}

export function logout(token: string): Promise<void> {
  return request<void>('/auth/logout', { method: 'POST', headers: authHeaders(token) });
}

export function getProfile(token: string): Promise<{ user: PublicUser }> {
  return request<{ user: PublicUser }>('/auth/me', { headers: authHeaders(token) });
}

export function updateProfile(token: string, input: ProfileInput): Promise<{ user: PublicUser }> {
  return request<{ user: PublicUser }>('/auth/me', {
    method: 'PATCH', headers: authHeaders(token), body: JSON.stringify(input),
  });
}

export function changePassword(token: string, currentPassword: string, newPassword: string): Promise<{ message: string }> {
  return request<{ message: string }>('/auth/change-password', {
    method: 'POST', headers: authHeaders(token), body: JSON.stringify({ currentPassword, newPassword }),
  });
}

export function errorMessage(caught: unknown, fallback: string): string {
  return caught instanceof Error ? caught.message : fallback;
}
