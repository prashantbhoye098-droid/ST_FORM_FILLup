import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';

import { viteSingleFile } from 'vite-plugin-singlefile';

/**
 * Serve the PDF.js worker, CMaps and standard fonts from our own origin
 * under /pdfjs/ instead of a third-party CDN.
 *
 * Why: the PVC card crop (and every other PDF tool) renders uploaded PDFs
 * with PDF.js. When the CDN copy of the worker/CMaps/fonts was slow or
 * blocked on the operator's network, PDF.js fell back to substitute fonts
 * and the Marathi/Devanagari text inside card PDFs came out garbled / in a
 * different language. Same-origin files always load and always match the
 * bundled pdfjs-dist version exactly.
 */
function pdfJsAssetsPlugin(): Plugin {
  const pdfjsDir = path.resolve(__dirname, 'node_modules/pdfjs-dist');
  const assets: Array<{from: string; to: string}> = [
    {from: path.join(pdfjsDir, 'build/pdf.worker.min.js'), to: 'pdf.worker.min.js'},
    {from: path.join(pdfjsDir, 'cmaps'), to: 'cmaps'},
    {from: path.join(pdfjsDir, 'standard_fonts'), to: 'standard_fonts'},
  ];
  return {
    name: 'mauli-pdfjs-assets',
    // Dev server: stream /pdfjs/* straight from node_modules.
    configureServer(server) {
      server.middlewares.use('/pdfjs', (req, res, next) => {
        const rel = decodeURIComponent((req.url || '').split('?')[0]).replace(/^\/+/, '');
        const file = assets
          .map((a) => (rel === a.to ? a.from : rel.startsWith(`${a.to}/`) ? path.join(a.from, rel.slice(a.to.length + 1)) : null))
          .find((f): f is string => Boolean(f));
        if (!file || !fs.existsSync(file) || !fs.statSync(file).isFile()) return next();
        res.setHeader('Content-Type', file.endsWith('.js') ? 'text/javascript' : 'application/octet-stream');
        fs.createReadStream(file).pipe(res);
      });
    },
    // Production build: copy into dist/pdfjs/ so Cloudflare serves them.
    closeBundle() {
      const outDir = path.resolve(__dirname, 'dist/pdfjs');
      for (const a of assets) {
        fs.cpSync(a.from, path.join(outDir, a.to), {recursive: true});
      }
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss(), viteSingleFile(), pdfJsAssetsPlugin()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
