const { build } = require('vite');
const config = require('../vite.config.cjs');

build({ ...config, configFile: false }).catch((error) => {
  console.error(error);
  process.exit(1);
});
