import { config } from './config.js';
import { createStore } from './store.js';
import { createApp } from './app.js';

const store = createStore(config.dataFile);
const app = createApp(config, store);

const server = app.listen(config.port, config.host, () => {
  console.log(
    `[${config.appName}] running in ${config.nodeEnv} mode on http://${config.host}:${config.port}`
  );
});

function shutdown(signal) {
  console.log(`Received ${signal}, shutting down gracefully...`);
  server.close(() => {
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
