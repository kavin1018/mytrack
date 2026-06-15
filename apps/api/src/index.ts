import './path-alias';
import { loadEnvConfig } from '@next/env';

// Import JSONObject type
import {} from '@mmhe/core/src/types/global';

const dev = process.env.NODE_ENV !== 'production';

(async () => {
  try {
    // load .env files
    loadEnvConfig('./', dev);

    // initialize modules
    require('@modules');

    /** `require` is needed for `npm run dev` */
    const server = require('./server');
    // run application
    await server.runServer();
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
})();
