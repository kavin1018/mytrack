import { useContext } from 'react';
import PageContext from './context';
import type PageProps from './types';

/**
 * Get the `pageProps` of current page.
 * @param key This params is for type inference only.
 */
export const usePageContext = <T extends keyof PageProps>(key: T) => {
  const context = useContext(PageContext);
  return context as PageProps[T];
};

export default usePageContext;
