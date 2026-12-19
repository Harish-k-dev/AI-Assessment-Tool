// The only place the frontend talks to the backend. No fetch() calls in components.
export const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/api/v1';

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string) { super(message); }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const isForm = init.body instanceof FormData;
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    ...init,
    headers: { ...(isForm ? {} : { 'Content-Type': 'application/json' }), ...init.headers },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiError(res.status, body?.error?.code ?? 'UNKNOWN', body?.error?.message ?? res.statusText);
  }
  return res.status === 204 ? (undefined as T) : res.json();
}

export const api = {
  get:   <T>(p: string) => request<T>(p),
  post:  <T>(p: string, b?: unknown) => request<T>(p, { method: 'POST', body: b ? JSON.stringify(b) : undefined }),
  put:   <T>(p: string, b: unknown) => request<T>(p, { method: 'PUT', body: JSON.stringify(b) }),
  patch: <T>(p: string, b: unknown) => request<T>(p, { method: 'PATCH', body: JSON.stringify(b) }),
  del:   <T>(p: string) => request<T>(p, { method: 'DELETE' }),
  upload:<T>(p: string, form: FormData) => request<T>(p, { method: 'POST', body: form }),
};
