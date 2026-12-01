/**
 * Lightweight zero-dependency static server for local preview & Puppeteer rendering.
 * Serves:
 *   /           -> public/
 *   /src/...    -> src/
 *   /audio/...  -> audio/
 *   /vendor/p5.min.js    -> node_modules/p5/lib/p5.min.js
 *   /vendor/p5.brush.js  -> node_modules/p5.brush/dist/p5.brush.js
 */

import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT_DIR = path.resolve(__dirname, '..');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.wav': 'audio/wav',
  '.mp4': 'video/mp4',
  '.map': 'application/json; charset=utf-8',
};

const VENDOR_FILES = {
  '/vendor/p5.min.js': path.join(ROOT_DIR, 'node_modules/p5/lib/p5.min.js'),
  '/vendor/p5.brush.js': path.join(ROOT_DIR, 'node_modules/p5.brush/dist/p5.brush.js'),
  '/vendor/p5.brush.js.map': path.join(ROOT_DIR, 'node_modules/p5.brush/dist/p5.brush.js.map'),
};

function resolveRequestPath(urlPath) {
  const clean = decodeURIComponent(urlPath.split('?')[0]);
  if (clean === '/favicon.ico') return 'NO_CONTENT';
  if (VENDOR_FILES[clean]) return VENDOR_FILES[clean];

  let target;
  if (clean === '/' || clean === '') {
    target = path.join(ROOT_DIR, 'public/index.html');
  } else if (clean.startsWith('/src/') || clean.startsWith('/audio/') || clean.startsWith('/out/')) {
    target = path.join(ROOT_DIR, clean.slice(1));
  } else {
    target = path.join(ROOT_DIR, 'public', clean.slice(1));
  }

  const resolved = path.resolve(target);
  if (!resolved.startsWith(ROOT_DIR)) return null;
  return resolved;
}

export async function startServer(port = 0) {
  const server = http.createServer(async (req, res) => {
    const filePath = resolveRequestPath(req.url || '/');
    if (filePath === 'NO_CONTENT') {
      res.writeHead(204);
      res.end();
      return;
    }
    if (!filePath) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }

    try {
      const data = await fs.readFile(filePath);
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, {
        'Content-Type': MIME[ext] || 'application/octet-stream',
        'Cache-Control': 'no-cache',
      });
      res.end(data);
    } catch {
      // p5.js v2 i18n requests /zh-CN.json based on <html lang="zh-CN">
      if (/^\/[a-z]{2}(?:-[A-Z]{2})?\.json$/i.test((req.url || '').split('?')[0])) {
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end('{}');
        return;
      }
      res.writeHead(404);
      res.end('Not found');
    }
  });

  await new Promise((resolve) => server.listen(port, '127.0.0.1', resolve));
  const addr = server.address();
  return {
    server,
    port: addr.port,
    url: `http://127.0.0.1:${addr.port}`,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

// CLI entry: `npm run dev`
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT) || 4173;
  const srv = await startServer(port);
  console.log(`《鹈鹕测试》预览服务已启动: ${srv.url}`);
  console.log(`  - 1080p 实时预览: ${srv.url}/?scale=1`);
  console.log(`  - 4K 原生预览:    ${srv.url}/?scale=2`);
}
