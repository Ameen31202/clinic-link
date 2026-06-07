const configuredApiUrl = import.meta.env.VITE_API_URL || '/api';
const API_BASE_URL = configuredApiUrl.replace(/\/$/, '');
const TOKEN_KEY = 'cl_auth_token';

export interface ApiUser {
  id: string;
  email: string;
  username?: string;
  full_name?: string;
  avatar?: string;
  role?: string;
  status?: string;
  user_metadata?: Record<string, unknown>;
}

export function getAuthToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const controller = new AbortController();
  const timeoutMs = Number(import.meta.env.VITE_API_TIMEOUT_MS || 12000);
  const timeout = window.setTimeout(() => controller.abort(), timeoutMs);

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
      signal: options.signal || controller.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new Error(`انتهت مهلة الاتصال مع MySQL API بعد ${Math.round(timeoutMs / 1000)} ثانية. افتح /api/health وتأكد أن السيرفر و MySQL يعملان.`);
    }
    throw new Error('تعذر الاتصال بسيرفر MySQL API. شغّل السيرفر عبر npm run dev وتأكد أن /api/health يعمل.');
  } finally {
    window.clearTimeout(timeout);
  }

  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json') ? await response.json() : await response.text();

  if (!response.ok) {
    if (response.status === 401) setAuthToken(null);
    const message = typeof payload === 'object' && payload && 'message' in payload
      ? String((payload as { message?: string }).message)
      : typeof payload === 'string' && payload.trim()
        ? `API request failed: ${response.status} - ${payload.slice(0, 300)}`
        : `API request failed: ${response.status}`;
    throw new Error(message);
  }

  if (typeof payload === 'object' && payload && 'data' in payload) {
    return (payload as { data: T }).data;
  }

  return payload as T;
}

export async function apiGet<T>(path: string): Promise<T> {
  return apiRequest<T>(path);
}

export async function apiPost<T>(path: string, body?: unknown): Promise<T> {
  return apiRequest<T>(path, { method: 'POST', body: JSON.stringify(body || {}) });
}

export async function apiPatch<T>(path: string, body?: unknown): Promise<T> {
  return apiRequest<T>(path, { method: 'PATCH', body: JSON.stringify(body || {}) });
}

export async function apiPut<T>(path: string, body?: unknown): Promise<T> {
  return apiRequest<T>(path, { method: 'PUT', body: JSON.stringify(body || {}) });
}

export async function apiDelete<T>(path: string): Promise<T> {
  return apiRequest<T>(path, { method: 'DELETE' });
}

export async function uploadBase64(dataUrl: string, fileName: string): Promise<{ url: string }> {
  return apiPost<{ url: string }>('/uploads/base64', { dataUrl, fileName });
}
