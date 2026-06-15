import PageContext from './context';

type Props = { pageProps: { [k: string]: any }; children: React.ReactNode };

export const Provider: React.FC<Props> = props => {
  return (
    <PageContext.Provider value={props.pageProps}>
      {props.children}
    </PageContext.Provider>
  );
};

export default Provider;
