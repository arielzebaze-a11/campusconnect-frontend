export const API_ENDPOINTS = {
  AUTH_BASE_URL: import.meta.env.VITE_AUTH_API_URL || 'http://localhost:8001',
} as const;