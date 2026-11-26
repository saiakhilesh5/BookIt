import { API_URL } from '../config';
import { clearTokens, getAccessToken, getRefreshToken, setTokens } from '../auth/tokenStore';
import type { AuthResponse, ListResponse, Meta } from './types';

export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export type QueryValue = string | number | boolean | null | undefined;

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  query?: Record<string, QueryValue>;
  headers?: Record<string, string>;
  auth?: boolean;
  signal?: AbortSignal;
  raw?: boolean;
}

export function buildQuery(params?: Record<string, QueryValue>) {
  if (!params) return '';
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') search.set(key, String(value));
  });
  const text = search.toString();
  return text ? `?${text}` : '';
}

export const errorMessage = (err: unknown, fallback = 'Something went wrong') =>
  err instanceof ApiError ? err.message : err instanceof Error && err.message ? err.message : fallback;

let unauthorizedHandler: (() => void) | null = null;
export const setUnauthorizedHandler = (fn: (() => void) | null) => {
  unauthorizedHandler = fn;
};

async function send<T>(path: string, opts: RequestOptions): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}${buildQuery(opts.query)}`, {
      method: opts.method ?? 'GET',
      headers: { 'Content-Type': 'application/json', ...opts.headers },
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
      signal: opts.signal,
    });
  } catch (err) {
    if (opts.signal?.aborted) throw err;
    throw new ApiError(0, 'NETWORK', 'Cannot reach the server. Check your connection.');
  }

  if (opts.raw) {
    if (!response.ok) throw await toApiError(response);
    return (await response.arrayBuffer()) as T;
  }

  const body = await response.json().catch(() => null);
  if (!response.ok || !body?.success) {
    throw new ApiError(
      response.status,
      body?.error?.code ?? `HTTP_${response.status}`,
      body?.error?.message ?? `Request failed (${response.status})`,
      body?.error?.details,
    );
  }
  return body as T;
}

async function toApiError(response: Response) {
  const body = await response.json().catch(() => null);
  return new ApiError(
    response.status,
    body?.error?.code ?? `HTTP_${response.status}`,
    body?.error?.message ?? `Request failed (${response.status})`,
    body?.error?.details,
  );
}

let refreshing: Promise<AuthResponse | null> | null = null;

// The refresh token rotates on every use, so concurrent callers must share one request.
export function refreshSession(): Promise<AuthResponse | null> {
  refreshing ??= (async () => {
    const refreshToken = await getRefreshToken();
    if (!refreshToken) return null;
    try {
      const session = await request<AuthResponse>('/auth/refresh', {
        method: 'POST',
        body: { refreshToken, client: 'mobile' },
        auth: false,
      });
      await setTokens(session.accessToken, session.refreshToken);
      return session;
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        await clearTokens();
        return null;
      }
      throw err;
    }
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

async function call<T>(
  path: string,
  opts: RequestOptions,
  read: (body: any) => T,
  retried: boolean,
  extraHeaders: Record<string, string> = {},
): Promise<T> {
  const headers: Record<string, string> = { ...opts.headers, ...extraHeaders };
  if (opts.auth !== false) {
    const token = await getAccessToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  try {
    const body = await send<any>(path, { ...opts, headers });
    return read(body);
  } catch (err) {
    const canRefresh =
      err instanceof ApiError &&
      err.status === 401 &&
      opts.auth !== false &&
      !path.startsWith('/auth/') &&
      !retried;
    if (!canRefresh) throw err;

    const session = await refreshSession();
    if (!session) {
      unauthorizedHandler?.();
      throw err;
    }
    return call(path, opts, read, true, { Authorization: `Bearer ${session.accessToken}` });
  }
}

export function request<T>(path: string, opts: RequestOptions = {}) {
  return call<T>(path, opts, (body) => body.data, false);
}

export function requestList<T>(path: string, opts: RequestOptions = {}): Promise<ListResponse<T>> {
  return call<ListResponse<T>>(path, opts, (body) => ({ items: body.data, meta: body.meta as Meta }), false);
}

export function requestBytes(path: string, opts: RequestOptions = {}) {
  return call<ArrayBuffer>(path, { ...opts, raw: true }, (data) => data, false);
}

export const newIdempotencyKey = () =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`;
