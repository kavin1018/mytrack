import { RequestModule } from '@mmhe/client';
import config from '@config';

const apiRequestModule: ReturnType<typeof RequestModule.create> =
  RequestModule.create({
    baseApiUrl: process.env.NEXT_PUBLIC_API_URL,
    cookieSessionName: config.COOKIE_SESSION_NAME,
  });

export default apiRequestModule;