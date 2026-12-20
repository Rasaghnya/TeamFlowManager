/**
 * HTTP client structured for a Django REST Framework + SimpleJWT backend.
 * Kept intentionally separate from mockRepository.ts so production integration
 * only requires setting VITE_USE_REAL_API=true and VITE_API_BASE_URL.
 */

const SESSION_STORAGE_KEY = 'teamflow_jwt_tokens_v1';

export interface TokenPair {
  access: string;
  refresh: string;
}

export class ApiError extends Error {
  status: number;
  details?: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

export const API_ENDPOINTS = {
  auth: {
    login: '/auth/token/',
    refresh: '/auth/token/refresh/',
    register: '/auth/register/',
    passwordReset: '/auth/password-reset/',
    me: '/auth/me/',
  },
  workspaces: '/workspaces/',
  workspaceDetail: (id: string) => `/workspaces/${id}/`,
  workspaceMembers: (id: string) => `/workspaces/${id}/members/`,
  projects: (workspaceId: string) => `/workspaces/${workspaceId}/projects/`,
  projectDetail: (id: string) => `/projects/${id}/`,
  tasks: (workspaceId: string) => `/workspaces/${workspaceId}/tasks/`,
  taskDetail: (id: string) => `/tasks/${id}/`,
  taskComments: (taskId: string) => `/tasks/${taskId}/comments/`,
  taskAttachments: (taskId: string) => `/tasks/${taskId}/attachments/`,
  activities: (workspaceId: string) => `/workspaces/${workspaceId}/activities/`,
  notifications: '/notifications/',
  calendarEvents: (workspaceId: string) => `/workspaces/${workspaceId}/events/`,
} as const;

export function getApiBaseUrl(): string {
  return import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';
}

export function isRealApiEnabled(): boolean {
  return import.meta.env.VITE_USE_REAL_API === 'true';
}

export function getStoredTokens(): TokenPair | null {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as TokenPair) : null;
  } catch {
    return null;
  }
}

export function setStoredTokens(tokens: TokenPair | null): void {
  try {
    if (!tokens) {
      localStorage.removeItem(SESSION_STORAGE_KEY);
    } else {
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(tokens));
    }
  } catch {
    // Ignore storage quota or sandbox restrictions
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit & { skipAuth?: boolean } = {}
): Promise<T> {
  const { skipAuth, headers, ...rest } = options;
  const tokens = getStoredTokens();

  const requestHeaders = new Headers(headers);
  if (!requestHeaders.has('Content-Type') && !(rest.body instanceof FormData)) {
    requestHeaders.set('Content-Type', 'application/json');
  }
  if (!skipAuth && tokens?.access) {
    requestHeaders.set('Authorization', `Bearer ${tokens.access}`);
  }

  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    ...rest,
    headers: requestHeaders,
  });

  if (response.status === 401 && !skipAuth && tokens?.refresh) {
    const refreshed = await fetch(`${getApiBaseUrl()}${API_ENDPOINTS.auth.refresh}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh: tokens.refresh }),
    });
    if (refreshed.ok) {
      const next = (await refreshed.json()) as { access: string };
      setStoredTokens({ access: next.access, refresh: tokens.refresh });
      requestHeaders.set('Authorization', `Bearer ${next.access}`);
      const retry = await fetch(`${getApiBaseUrl()}${path}`, { ...rest, headers: requestHeaders });
      if (retry.ok) {
        return retry.status === 204 ? (undefined as T) : ((await retry.json()) as T);
      }
    }
    setStoredTokens(null);
  }

  if (!response.ok) {
    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      payload = await response.text();
    }
    const message =
      typeof payload === 'object' && payload !== null && 'detail' in payload
        ? String((payload as { detail: string }).detail)
        : `Request failed with status ${response.status}`;
    throw new ApiError(message, response.status, payload);
  }

  return response.status === 204 ? (undefined as T) : ((await response.json()) as T);
}
