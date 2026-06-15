import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';
import { Express } from 'express';
import serverConfig from '@config';


const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Orion Api',
      version: '1.0.0',
      description: 'A simple Express Library API'
    },
    basePath: '/', // Base path (optional)
    servers: [
      {
        url: process.env.API_URL,
      },
      {
        url: process.env.LOCAL_API_URL
      },
      {
        url: process.env.DEPLOY_API_URL
      },
      {
        url: process.env.DEV_API_URL
      },
      {
        url: process.env.UAT_API_URL
      },
      {
        url: process.env.PROD_API_URL
      }
    ]
  },
  apis: [serverConfig.ROUTES_PATH+'/*.ts', serverConfig.ADMIN_ROUTE_PATH+'/*.ts', serverConfig.USER_ROUTE_PATH+'/*.ts']
};

const specs = swaggerJsdoc(options);

export function setupSwagger(app: Express):void {
  // app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs));
  app.use(serverConfig.API_DOCS_PATH, swaggerUi.serve, swaggerUi.setup(specs));
}