import ssrModule from '@modules/ssr';
import useRouterQuery, {
  Mapping,
  parseQuery,
} from '@mmhe/client/hooks/useRouterQuery';
import { GetServerSideProps } from 'next';

type Item = { itemId: string; name: string };
type Props = { items: Item[] };

type DefaultQuery = {
  item_id: string | null;
  category_id: string | null;
  limit: number;
  offset: number;
};

const ROWS_PER_PAGE = 20;

const defaultQuery: DefaultQuery = {
  item_id: null,
  category_id: null,
  limit: ROWS_PER_PAGE,
  offset: 0,
};

const queryMapping: Mapping<DefaultQuery> = {
  item_id: data => data || null,
  category_id: data => data || null,
  limit: data => Number(data),
  offset: data => Number(data),
};

export const ItemListPage: FCPage<Props> = props => {
  const { items } = props;
  const { query, setQuery, refetch } = useRouterQuery(
    defaultQuery,
    queryMapping
  );

  const handlePageReload = () => {
    refetch();
  };

  const handleNextPage = () => {
    setQuery({ offset: query.offset + ROWS_PER_PAGE });
  };

  const handleClearFilter = () => {
    setQuery({ item_id: null, category_id: null, limit: null, offset: null });
  };

  return (
    <div>
      <h1>Items</h1>

      {items.map(item => (
        <p key={item.itemId}>{item.name}</p>
      ))}
    </div>
  );
};


export const getServerSideProps: GetServerSideProps<Props> =
  ssrModule.getServerSideProps<Props>(
  async (context, user) => {
    const query = parseQuery(context.query, defaultQuery, queryMapping);

    // get data from database
    const items: Item[] = [];

    return { props: { items } };
  },
  {
    /*
      Set it to `true` so whenever a non-authorized user visit 
      this page, redirect him to login page. The default value can 
      be set at `ssrModule` module.
    */
    requireAuth: true,
  }
);

export default ItemListPage;
