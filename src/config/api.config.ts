export const API_ENDPOINTS = {
  AUTH_BASE_URL: import.meta.env.VITE_AUTH_API_URL || 'http://localhost:8001',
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
