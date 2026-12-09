const GATEWAY_URL = import.meta.env.VITE_AUTH_API_URL || 'https://campusconnect-gateway-h7m3.onrender.com';

export const API_ENDPOINTS = {
  GATEWAY_BASE_URL: GATEWAY_URL,
  AUTH_BASE_URL: GATEWAY_URL,
  COURSES_BASE_URL: `${GATEWAY_URL}/api/v1/courses`,
  PERFORMANCE_BASE_URL: `${GATEWAY_URL}/api/v1/performance`,
  ENROLLMENTS_BASE_URL: `${GATEWAY_URL}/api/enrollments`,
  STUDENTS_BASE_URL: `${GATEWAY_URL}/students`,
  LIBRARY_BASE_URL: `${GATEWAY_URL}/api/library`,
};

export async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs = 25000
): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
  }
}

export async function apiRequest<T>(
  url: string,
  options: RequestInit = {}
): Promise<{ ok: boolean; status: number; data: T | null; error?: string }> {
  const token = localStorage.getItem('uy1_access_token');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  try {
    const res = await fetchWithTimeout(url, { ...options, headers });
    const text = await res.text();
    let parsed: unknown = null;
    try {
      parsed = text ? JSON.parse(text) : null;
    } catch {
      parsed = null;
    }

    if (!res.ok) {
      const detail =
        parsed && typeof parsed === 'object' && 'detail' in parsed
          ? String((parsed as { detail: unknown }).detail)
          : parsed && typeof parsed === 'object' && 'message' in parsed
            ? Array.isArray((parsed as { message: unknown }).message)
              ? (parsed as { message: string[] }).message.join(', ')
              : String((parsed as { message: unknown }).message)
            : parsed && typeof parsed === 'object' && 'error' in parsed
              ? String((parsed as { error: unknown }).error)
              : `Erreur HTTP ${res.status}`;
      return { ok: false, status: res.status, data: null, error: detail };
    }

    return { ok: true, status: res.status, data: parsed as T };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return {
        ok: false,
        status: 408,
        data: null,
        error: 'Le microservice met du temps à se réveiller sur Render. Réessayez dans quelques secondes.',
      };
    }
    return {
      ok: false,
      status: 0,
      data: null,
      error: 'Service temporairement inaccessible.',
    };
  }
}
