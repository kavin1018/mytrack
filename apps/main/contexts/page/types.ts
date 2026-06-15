/*
 * Define all the page props type here
 *
 * NOTE: getServerSideProps returned data should be specific to the webpage,
 * in order to avoid large amount of data causing heavy traffic.
 *
 */
export type PageProps = {
  '/': { sessionID: string | null }; // home page
};

export default PageProps;
