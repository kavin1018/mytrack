import useUserContext from '@hooks/useUserContext';
import { SessionReminderDialog } from '@mmhe/client';

export default function SessionReminder() {
  const userContext = useUserContext();

  return (
    <SessionReminderDialog
      sessionExpiredAt={userContext.user?.expiredAt}
      authenticated={Boolean(userContext.user)}
    />
  );
}
