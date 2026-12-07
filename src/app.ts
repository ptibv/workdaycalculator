import express from 'express';
import logger from '@ptibv/generic-logger';

// business logic classes
import { appConfig } from './appConfig';
import Workdays from './Workdays';
import DiskCache from './DiskCache';
import Config from './Config';

import registerRoutes from './middleware/registerRoutes';
import initializeSwagger from './middleware/initializeSwagger';
import handleFailures from './middleware/handleFailures';

// create the express application
const app = express();
app.use(express.json());

initializeSwagger(app);

// Setup the application
const cache = new DiskCache(appConfig.cacheDir);
const workdays = new Workdays(cache);
const config = new Config(cache, workdays, appConfig.configDir);

// regenerates all the configs and puts then in memory
// and on disk if the config has changed
config.regenerateCache();

// define all the endpoints
registerRoutes(app, workdays, config);
handleFailures(app);

// start the application
app.listen(8181, (): void => {
  logger.info('listening for requests');
});

// node is PID 1 in the image, where a signal without a handler is ignored
['SIGTERM', 'SIGINT'].forEach((signal) => process.on(signal, () => process.exit(0)));
