import ssrModule from '@modules/ssr';
import clientConfig from 'config';
import { GetServerSideProps } from 'next';

const HomePage: FCPage = () => null;

export const getServerSideProps: GetServerSideProps =
  ssrModule.getServerSideProps(async context => {
    const locale = context.locale;

    return {
      redirect: {
        destination: `/${locale}${clientConfig.VERIFIED_LOGIN_REDIRECT_URL}`,
        permanent: false,
      },
    };
  }
);

export default HomePage;
