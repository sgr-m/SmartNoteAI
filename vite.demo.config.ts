import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

function renameDemoHtmlToIndex(): Plugin {
  return {
    name: 'rename-demo-html-to-index',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const demoHtml = bundle['demo.html'];
      if (demoHtml) {
        demoHtml.fileName = 'index.html';
        delete bundle['demo.html'];
        bundle['index.html'] = demoHtml;
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), renameDemoHtmlToIndex()],
  base: './',
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src/renderer'),
      '@shared': path.resolve(__dirname, 'src/shared'),
    },
  },
  define: {
    'import.meta.env.VITE_WEB_DEMO': JSON.stringify('true'),
  },
  build: {
    outDir: 'website/dist/demo',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: path.resolve(__dirname, 'demo.html'),
      },
    },
  },
});
