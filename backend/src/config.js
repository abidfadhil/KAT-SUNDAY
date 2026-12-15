import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(__dirname, '..');

function parseBoolean(value, fallback) {
  if (value === undefined || value === '') return fallback;
  return String(value).toLowerCase() === 'true';
}

function parsePort(value, fallback) {
  const parsed = Number.parseInt(value ?? String(fallback), 10);
  if (Number.isNaN(parsed) || parsed < 1 || parsed > 65535) {
    throw new Error(`Invalid PORT configuration: ${value}`);
  }
  return parsed;
}

/**
 * Loads and validates Twelve-Factor environment configuration for the API.
 */
export function loadConfig(env = process.env) {
  const rawCors = env.CORS_ORIGIN || 'http://localhost:5173';
  const corsOrigins = rawCors
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  const dataFile = env.DATA_FILE || './data/store.json';
  const resolvedDataFile = path.isAbsolute(dataFile)
    ? dataFile
    : path.resolve(backendRoot, dataFile);

  return Object.freeze({
    nodeEnv: env.NODE_ENV || 'development',
    host: env.HOST || '0.0.0.0',
    port: parsePort(env.PORT, 3001),
    appName: env.APP_NAME || 'Campus Lost & Found API',
    corsOrigins,
    dataFile: resolvedDataFile,
    adminNim: (env.ADMIN_NIM || 'admin').toLowerCase(),
    allowDemoLogin: parseBoolean(env.ALLOW_DEMO_LOGIN, true),
    logLevel: env.LOG_LEVEL || 'info',
  });
}

export const config = loadConfig();
