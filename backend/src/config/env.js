import dotenv from 'dotenv';

dotenv.config();

const parseBool = (value, fallback = false) => {
  if (value === undefined || value === '') return fallback;
  return String(value).toLowerCase() === 'true';
};

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT) || 5000,
  clientUrl:
    process.env.CLIENT_URL ||
    process.env.RENDER_EXTERNAL_URL ||
    'http://localhost:5173',
  mongoUri: process.env.MONGO_URI || '',
  useMemoryDbFallback: parseBool(process.env.USE_MEMORY_DB, true),
  jwtSecret: process.env.JWT_SECRET || 'notionbd_fallback_dev_secret_change_me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT) || 587,
    secure: parseBool(process.env.SMTP_SECURE, false),
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || 'NotionBD Workspace <no-reply@notionbd.app>',
  },
};
