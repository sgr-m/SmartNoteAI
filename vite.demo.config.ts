import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import fs from 'fs';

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
    closeBundle() {
      // Exclude heavy Survey of India & Topographical map assets from online Web Demo output
      const mapsOutDir = path.resolve(__dirname, 'website/dist/demo/assets/maps');
      if (!fs.existsSync(mapsOutDir)) return;
      const entries = fs.readdirSync(mapsOutDir, { withFileTypes: true });
      const keepTextures = new Set(['earth_globe_texture_hd.jpg']);
      for (const entry of entries) {
        const fullPath = path.join(mapsOutDir, entry.name);
        if (entry.isDirectory()) {
          fs.rmSync(fullPath, { recursive: true, force: true });
        } else if (!keepTextures.has(entry.name)) {
          fs.rmSync(fullPath, { force: true });
        }
      }
      // Provide lightweight texture at earth_globe_texture.jpg path for 3D Globe Lab
      const hdTex = path.join(mapsOutDir, 'earth_globe_texture_hd.jpg');
      const stdTex = path.join(mapsOutDir, 'earth_globe_texture.jpg');
      if (fs.existsSync(hdTex) && !fs.existsSync(stdTex)) {
        fs.copyFileSync(hdTex, stdTex);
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
