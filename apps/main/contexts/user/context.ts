import { createContext } from 'react';
import ssrModule from '@modules/ssr';

export type AuthState = 'init' | 'authorized' | 'unauthorized';

export type User = Awaited<ReturnType<(typeof ssrModule)['config']['getUser']>>;

export const UserContext = createContext<{
  user: User | null;
  refetch: () => Promise<boolean>;
}>({
  user: null,
  refetch: async () => true,
});

export default UserContext;
