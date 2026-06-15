export declare global {
  namespace NodeJS {
    interface ProcessEnv {
      NODE_ENV: string;
      PORT: string;
      HOST_PROTOCOL: 'http' | 'https';
      HOST: string;

      // sentry
      SENTRY_DSN: string;

      // cookie
      COOKIE_NAME: string;
      COOKIE_SECRET: string;
      COOKIE_SAME_SITE: 'TRUE' | 'FALSE';

      DB_USER: string;
      DB_PASSWORD: string;
      DB_SERVER: string;
      DB_NAME: string;

      COMMON_DB_USER: string;
      COMMON_DB_PASSWORD: string;
      COMMON_DB_SERVER: string;
      COMMON_DB_NAME: string;
      COMMON_DB_APPS_NAME: string;
      COMMON_DB_SAP_NAME: string;
    }
  }
}
