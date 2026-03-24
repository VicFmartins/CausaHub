export default () => ({
  app: {
    env: process.env.NODE_ENV ?? 'development',
    port: parseInt(process.env.API_PORT ?? '3001', 10),
    corsOrigins: (process.env.API_CORS_ORIGINS ?? 'http://localhost:3000')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
    logDir: process.env.LOG_DIR ?? 'logs',
  },
  auth: {
    jwtSecret: process.env.API_JWT_SECRET ?? '',
    jwtRefreshSecret: process.env.API_JWT_REFRESH_SECRET ?? '',
    jwtExpiresIn: process.env.API_JWT_EXPIRES_IN ?? '15m',
  },
  database: {
    url: process.env.DATABASE_URL ?? '',
  },
  redis: {
    host: process.env.REDIS_HOST ?? 'localhost',
    port: parseInt(process.env.REDIS_PORT ?? '6379', 10),
    password: process.env.REDIS_PASSWORD ?? '',
  },
  ai: {
    serviceUrl: process.env.AI_SERVICE_URL ?? 'http://localhost:8000',
    timeoutMs: parseInt(process.env.AI_SERVICE_TIMEOUT_MS ?? '60000', 10),
    internalToken: process.env.AI_SERVICE_INTERNAL_TOKEN ?? '',
  },
});
