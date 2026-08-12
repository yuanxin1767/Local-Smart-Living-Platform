const vuePlugin = require('@vitejs/plugin-vue');
const autoImportPlugin = require('unplugin-auto-import/dist/vite.cjs');
const componentsPlugin = require('unplugin-vue-components/dist/vite.cjs');
const { ElementPlusResolver } = require('unplugin-vue-components/resolvers');
const path = require('path');

const backendTarget = process.env.VITE_API_PROXY_TARGET || 'http://localhost:8083';

module.exports = {
  root: __dirname,
  plugins: [
    (vuePlugin.default || vuePlugin)(),
    (autoImportPlugin.default || autoImportPlugin)({
      imports: ['vue', 'vue-router', 'pinia'],
      resolvers: [ElementPlusResolver()],
      dts: false
    }),
    (componentsPlugin.default || componentsPlugin)({
      resolvers: [ElementPlusResolver()],
      dts: false
    })
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src')
    }
  },
  build: {
    outDir: path.resolve(__dirname, '../src/main/resources/static'),
    emptyOutDir: true,
    assetsDir: 'assets'
  },
  css: {
    preprocessorOptions: {
      scss: {
        silenceDeprecations: ['legacy-js-api']
      },
      sass: {
        silenceDeprecations: ['legacy-js-api']
      }
    }
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
    proxy: {
      '/api': {
        target: backendTarget,
        changeOrigin: true,
        rewrite: (requestPath) => requestPath.replace(/^\/api/, '')
      },
      '/blogs': {
        target: backendTarget,
        changeOrigin: true
      }
    }
  }
};
