import path from 'path';
import moduleAlias from 'module-alias';
import { isMainThread } from 'worker_threads';

// NOTE: Add more alias if needed
const PATHS: Record<string, string> = {
  '@root': '.',
  '@utils': 'utils',
  '@models': 'models',
  '@config': 'config',
  '@modules': 'modules',
  '@services': 'services',
  '@constants': 'constants',
  '@controllers': 'controllers',
  '@middlewares': 'middlewares',
  '@validators': 'validators',
};

let root = '';
let isRunningInWorkerThread = !isMainThread;
if (
  process.env.NODE_ENV === 'production' ||
  isRunningInWorkerThread /** on cron scripts */
) {
  root = path.join(process.cwd(), 'dist');
} else {
  root = path.join(process.cwd(), 'src');
}

for (const [alias, target] of Object.entries(PATHS)) {
  moduleAlias.addAlias(alias, path.join(root, target));
}
