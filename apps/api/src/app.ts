import Cors from 'cors';
import logger from 'morgan';
import express from 'express';
import cookieParser from 'cookie-parser';
import sentryModule from '@modules/sentry';
import { errorRequestHandler } from '@mmhe/server';
import { errorHandler } from './middleware/errorHandler';
import { setupSwagger } from './config/swaggerConfig';
import './bree';

import router from './routes';
import serverConfig from '@root/config';
const expressApp = express();

// Base path handler for /mypms/api
expressApp.get('/mytrack/api', (req, res) => {
  res.status(200).send('OK'); 
});

// prevent app from being offloaded
// expressApp.get('/', (req, res, next) => {
//   if (req.headers['user-agent']?.includes('AlwaysOn')) {
//     res.status(200).send('OK');
//   } else {
//     next();
//   }
// });

sentryModule.requestHandler(expressApp);

expressApp.use(express.json({ limit: '10mb' }));
expressApp.use(express.urlencoded({ limit: '10mb',  extended: true }));
expressApp.disable('x-powered-by');
// accept proxy parameters
expressApp.set('trust proxy', true);
expressApp.use(cookieParser());
expressApp.use(Cors({ origin: serverConfig.CORS_ORIGINS, credentials: true }));

// logger
expressApp.use(logger(serverConfig.LOG_STRING));
// express router
expressApp.use(serverConfig.API_PATH, router);
setupSwagger(expressApp);
expressApp.use(errorHandler);  // Error handling middleware
sentryModule.errorHandler(expressApp);

// error handler
// expressApp.use(errorRequestHandler);

export { expressApp };
