import http from 'http';
import path from 'path';
import { mkdirpSync } from 'mkdirp';
import serverConfig from '@root/config';
import { expressApp } from './app';
import moment from 'moment-timezone';
const port = process.env.PORT || 80;
// const dev = process.env.NODE_ENV !== 'production';

export const runServer = async () => {
  // initialize build folder, create folder if doesn't exist
  mkdirpSync(path.join(process.cwd(), serverConfig.UPLOAD_FILE_PATH, `tmp`));

  const httpServer = http.createServer(expressApp);

  httpServer.listen(port, (err?: any) => {
    if (err) throw err;
    console.log(
      `> Ready on localhost:${port} - env ${
        process.env.NODE_ENV
      } at ${moment().tz('Asia/Kuala_Lumpur').format('YYYY-MM-DD HH:mm:ss')}`
    );
  });
};

export default runServer;
