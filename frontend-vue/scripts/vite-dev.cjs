const { createServer } = require('vite');
const config = require('../vite.config.cjs');

createServer({ ...config, configFile: false })
  .then(async (server) => {
    await server.listen();
    server.printUrls();
  })
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
