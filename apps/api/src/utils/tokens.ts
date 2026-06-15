import crypto from 'crypto';
import serverConfigs from '@root/config';

export const signSessionToken = (sessionId: string) => {
  const hmac = crypto
    .createHmac(serverConfigs.TOKEN_ALGORITHM, process.env.COOKIE_SECRET)
    .update(sessionId)
    .digest('base64');

  return [sessionId, hmac].join(serverConfigs.TOKEN_SEPARATOR);
};

export const getSessionIdFromToken = (sessionToken: string) => {
  try {
    const session_id = sessionToken.split(
      serverConfigs.TOKEN_SEPARATOR
    )[0] as string;
    const generatedSessionToken = signSessionToken(session_id || '');
    return sessionToken === generatedSessionToken ? session_id : null;
  } catch (err) {
    console.error(`Session token cannot be validated`, err);
    return null;
  }
};
