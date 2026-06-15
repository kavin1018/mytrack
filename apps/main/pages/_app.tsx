import Head from 'next/head';
import { config } from '../../../packages/my-track';
import { useRouter, type Router } from 'next/router';
import { CacheProvider, EmotionCache } from '@emotion/react';
import snackbar from '@modules/snackbar';
import msalModule from '@modules/msal';
import confirmDialog from '@modules/confirm-dialog';
import { createEmotionCache } from '@mmhe/client/utils/emotion';
import { withAppLayout } from '@utils/layout';
import PageProvider from '@contexts/page/Provider';
import UserProvider from '@contexts/user/Provider';
import ThemeProvider from '@contexts/theme/Provider';
import NProgress from '@components/NProgress';
import SessionReminder from '@components/SessionReminder';
import clientConfig from '../config';
import '../public/styles/globals.css';
import 'nprogress/nprogress.css';
import Layout from '@components/Layout';
import React from 'react';

type Props = {
  Component: NextPageWithLayout;
  router: Router;
  //this any type is from the "import { AppProps } from 'next/app'"
  pageProps: any;
  children?: React.ReactNode;
  emotionCache?: EmotionCache;
};

// Client-side cache, shared for the whole session of the user in the browser.
const clientSideEmotionCache = createEmotionCache();

function MyApp(props: Props) {
  const { children, pageProps, emotionCache = clientSideEmotionCache } = props;

  const router = useRouter();
  const isEmbed =
    router.locale === 'embed-without-menu' || router.locale === 'embed';

  const title = props.Component.pageTitle
    ? [props.Component.pageTitle, config.APP_NAME].join(' - ')
    : config.APP_NAME;

  const noLayoutPaths = ['/404'];

  // Check if the current path is in the list of no-layout paths
  const useLayout = !noLayoutPaths.includes(router.pathname);

  return (
    <msalModule.Provider>
      <Head>
        <title>{title}</title>

        <link
          rel="icon"
          href={`${clientConfig.BASE_PATH}/assets/images/favicon.png`}
        />

        {process.env.NEXT_PUBLIC_NO_INDEX === 'TRUE' && (
          <meta name="robots" content="noindex, nofollow" />
        )}
      </Head>

      <PageProvider pageProps={pageProps}>
        <CacheProvider value={emotionCache}>
          <UserProvider>
            <ThemeProvider>
              {useLayout ? (
                <Layout>
                  {children}
                  <snackbar.Snackbar />
                  <NProgress />
                  <confirmDialog.Dialog />
                  {!isEmbed && <SessionReminder />}
                </Layout>
              ) : (
                <>
                  {children}
                  <snackbar.Snackbar />
                  <NProgress />
                  <confirmDialog.Dialog />
                  {!isEmbed && <SessionReminder />}
                </>
              )}
            </ThemeProvider>
          </UserProvider>
        </CacheProvider>
      </PageProvider>
    </msalModule.Provider>
  );
}

export default withAppLayout(MyApp);
