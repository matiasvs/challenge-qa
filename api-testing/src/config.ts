export const DUMMYJSON_BASE_URL = (
  process.env.API_BASE_URL || 'https://dummyjson.com'
).replace(/\/+$/, '');

export const API_SLA_TIMEOUT_MS = Number(process.env.API_SLA_TIMEOUT_MS ?? 5_000);
export const REQUEST_TIMEOUT_MS = 20_000;

