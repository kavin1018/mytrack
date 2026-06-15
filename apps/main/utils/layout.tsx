import React from 'react';

type Props = {
  //this any type is from the "import { AppProps } from 'next/app'"
  pageProps: any;
  Component: NextPageWithLayout;
};

const getChildren =
  (getLayouts: GetLayoutFunc[]) => (children: Parameters<GetLayoutFunc>[0]) => {
    let currentChildren = children;

    for (let i = getLayouts.length - 1; i >= 0; i--) {
      const getLayout = getLayouts[i];
      if (!getLayout) continue;

      currentChildren = getLayout(currentChildren);
    }

    return currentChildren;
  };

export const withAppLayout =
  <T extends Props>(App: React.FC<T>): React.FC<T> =>
  props => {
    const { Component, pageProps } = props;
    const { getLayout = [] } = Component;

    const getLayouts = Array.isArray(getLayout) ? getLayout : [getLayout];
    const children = getChildren(getLayouts)(<Component {...pageProps} />);

    return <App {...props}>{children}</App>;
  };
