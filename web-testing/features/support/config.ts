export const WEB_BASE_URL =
  (process.env.WEB_BASE_URL || 'https://www.sportclub.com.ar').replace(/\/+$/, '');

export const SEDES_API_PATH_FRAGMENT = '/v1/sedes';
export const DEFAULT_ELEMENT_TIMEOUT_MS = 15_000;
export const NAVIGATION_TIMEOUT_MS = 30_000;
export const DEFAULT_VIEWPORT = { width: 1920, height: 1080 } as const;

