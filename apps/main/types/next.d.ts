import { NextPage } from 'next';

declare global {
  type PageCustomProps = {
    pageTitle?: string;
    getLayout?: GetLayoutFunc | GetLayoutFunc[];
    requireAuth?: boolean;
  };
  export type GetLayoutFunc = (page: React.ReactElement) => React.ReactElement;
  export type NextPageWithLayout = NextPage & PageCustomProps;
  export type FCPage<P extends { [key: string]: any } = {}> = React.FC<P> &
    PageCustomProps;
}
