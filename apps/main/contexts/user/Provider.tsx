import { useRouter } from 'next/router';
import UserContext from './context';
import usePageContext from '@contexts/page/hook';
import { useEvent } from '@mmhe/client';
import ssrModule from '@modules/ssr';

type Props = { children: React.ReactNode };
type User = Awaited<ReturnType<(typeof ssrModule)['config']['getUser']>>;

export const Provider: React.FC<Props> = props => {
  const router = useRouter();
  const pageContext = usePageContext('/');
  const ssrUser = (pageContext as any)[ssrModule.config.userKey] as
    | User
    | undefined;

  const user = ssrUser || null;

  const refetch = useEvent(() => router.replace(router.asPath));

  return (
    <UserContext.Provider value={{ user, refetch }}>
      {props.children}
    </UserContext.Provider>
  );
};

export default Provider;
