/**
 * Twelve-Factor III (Config): all environment-specific settings come from Vite env vars.
 */
export const config = Object.freeze({
  appName: import.meta.env.VITE_APP_NAME || 'Campus Lost & Found',
  appEnv: import.meta.env.VITE_APP_ENV || import.meta.env.MODE || 'development',
  apiBaseUrl: (import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001/api').replace(/\/+$/, ''),
  apiTimeoutMs: Number.parseInt(import.meta.env.VITE_API_TIMEOUT_MS || '5000', 10),
  enableDemoHint: String(import.meta.env.VITE_ENABLE_DEMO_HINT ?? 'true').toLowerCase() === 'true',
});
