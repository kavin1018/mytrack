import { constants } from '@mmhe/core';

const origin = `https://${process.env.NEXT_PUBLIC_HOST}`;

export default {
  NOTIFICATION_DISMISS_DURATION: 3000,

  DEFAULT_PAGE_REQUIRE_AUTH: true,

  ROWS_PER_PAGE: 20,

  REDIRECT_QUERY: 'redirect_url',

  APP_ID: 'eAT' as const satisfies constants.AppId,

  BASE_PATH: '/mytrack',

  VERIFIED_LOGIN_REDIRECT_URL: '/user/submissions',

  SYSTEM_NAME: 'my Track',

  SIGN_IN_URL: `${origin}/auth/sign-in`,

  SIGN_OUT_URL: `${origin}/auth/sign-out`,

  MAIN_HOST: process.env.NEXT_PUBLIC_HOST,

  COOKIE_SESSION_NAME: 'connect.sid',
};
