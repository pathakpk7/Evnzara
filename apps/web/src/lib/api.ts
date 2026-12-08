export const API_BASE =
  process.env.NEXT_PUBLIC_API_URL ||
  (process.env.NEXT_PUBLIC_VERCEL_ENV ? '/api/v1' : 'http://localhost:4000/api/v1');

export const ASSET_BASE = API_BASE.replace(/\/api\/v1$/, '');

/**
 * Resolves the API URL for both browser client calls and Next.js server functions.
 * On Vercel server functions, uses the injected `API_URL` service binding when available.
 */
export function resolveApiUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  if (typeof window === 'undefined' && process.env.API_URL) {
    return new URL(`/api/v1${normalized}`, process.env.API_URL).toString();
  }
  return `${API_BASE}${normalized}`;
}

export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('evnzara_token');
}

export function setStoredToken(token: string | null) {
  if (typeof window === 'undefined') return;
  if (token) {
    localStorage.setItem('evnzara_token', token);
  } else {
    localStorage.removeItem('evnzara_token');
  }
}

export function getActiveOrgId(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('evnzara_org_id');
}

export function setActiveOrgId(orgId: string | null) {
  if (typeof window === 'undefined') return;
  if (orgId) {
    localStorage.setItem('evnzara_org_id', orgId);
  } else {
    localStorage.removeItem('evnzara_org_id');
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers || {});
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(resolveApiUrl(path), {
    ...options,
    headers,
    credentials: 'include',
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const err = (await res.json()) as { message?: string | string[] };
      if (Array.isArray(err.message)) {
        message = err.message.join(', ');
      } else if (err.message) {
        message = err.message;
      }
    } catch {
      // ignore json parse error
    }
    throw new Error(message);
  }

  return res.json() as Promise<T>;
}

export function formatMoney(amount: number, currency = 'INR'): string {
  try {
    return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString()}`;
  }
}
