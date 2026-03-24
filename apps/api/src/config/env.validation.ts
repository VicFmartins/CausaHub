type EnvConfig = Record<string, unknown>;

function asString(config: EnvConfig, key: string): string {
  return String(config[key] ?? '').trim();
}

function ensureRequired(config: EnvConfig, key: string): void {
  if (!asString(config, key)) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
}

function ensurePositiveInteger(config: EnvConfig, key: string): void {
  const value = Number(config[key]);
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`Environment variable ${key} must be a positive integer`);
  }
}

export function validateEnv(config: EnvConfig): EnvConfig {
  ensureRequired(config, 'DATABASE_URL');
  ensureRequired(config, 'API_JWT_SECRET');
  ensureRequired(config, 'API_JWT_REFRESH_SECRET');
  ensureRequired(config, 'AI_SERVICE_URL');
  ensureRequired(config, 'AI_SERVICE_INTERNAL_TOKEN');

  ensurePositiveInteger(config, 'API_PORT');
  ensurePositiveInteger(config, 'REDIS_PORT');

  if (config.AI_SERVICE_TIMEOUT_MS) {
    ensurePositiveInteger(config, 'AI_SERVICE_TIMEOUT_MS');
  }

  return config;
}
