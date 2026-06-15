import type { BinaryToTextEncoding } from 'crypto';

export default {
  APP_ID: 'eAT',
  DELEGATION_APP_ID: 'eTA',
  DEFAULT_ID_LENGTH: 20,
  TOKEN_ID_LENGTH: 40,

  REQUEST_HEADER_AUTHORIZATION_PREFIX: `Bearer`,

  CORS_ORIGINS: [
    `http://localhost:3000`,
    `http://localhost:8080`,
    `https://${process.env.HOST}`,
  ],

  // server routes
  // API_PATH: `/myapp/api`,
  API_PATH: `/mytrack/api`,
  UPLOAD_FILE_PATH: `/uploads`,

  LOG_STRING: `:date[web] :remote-addr :status :method :url :response-time ms - :res[content-length]`,

  // token encryption
  TOKEN_ALGORITHM: 'sha256',
  TOKEN_ENCODING: 'hex' as BinaryToTextEncoding,
  TOKEN_SEPARATOR: '.',
  API_DOCS_PATH: '/mytrack/api-docs',
  ROUTES_PATH: './src/routes',
  ADMIN_ROUTE_PATH: './src/routes/admin',
  USER_ROUTE_PATH: './src/routes/user',
};
