import { useContext } from 'react';
import UserContext from './context';

type Variant = 'required' | 'optional';

export const useUserContext = <T extends Variant>(
  type: T = 'optional' as T
) => {
  const context = useContext(UserContext);

  if (
    !context.user &&
    type === 'required' &&
    process.env.NODE_ENV !== 'production'
  ) {
    console.error(
      new Error(
        `"required" was used in useUserContext but getting null user. It might cause runtime error in production`
      )
    );
  }

  type User = NonNullable<(typeof context)['user']>;
  type Refetch = (typeof context)['refetch'];

  return context as T extends 'required'
    ? { user: User; refetch: Refetch }
    : { user: User | null; refetch: Refetch };
};

export default useUserContext;
