import { DbModule } from '@mmhe/server';
import { type MyAppDatabase } from './types';

const { unstable_create2: create } = DbModule;

type MyAppModule = ReturnType<typeof create<MyAppDatabase>>;
export const dbModule: MyAppModule = create<MyAppDatabase>({
  dbUser: process.env.DB_USER,
  dbPassword: process.env.DB_PASSWORD,
  dbDatabase: process.env.DB_NAME,
  server: process.env.DB_SERVER,
  debugMode: true,
});

export const ipsAppDbModule: DbModule.IPSAppModule = DbModule.getIPSAppModule(
  process.env.COMMON_DB_APPS_NAME
);
