import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { exec } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DIST_DIR = path.join(__dirname, 'web', 'dist');
const HOST = process.env.HOST || '127.0.0.1';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

function parseArgs(argv) {
  let port = Number(process.env.PORT || 3000);
  let openBrowser = false;
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--port' && argv[i + 1]) {
      port = Number(argv[i + 1]);
      i += 1;
    } else if (argv[i] === '--open') {
      openBrowser = true;
    }
  }
  return { port: Number.isFinite(port) && port > 0 ? port : 3000, openBrowser };
}

function openUrlInBrowser(url) {
  if (process.platform === 'win32') {
    exec(`cmd /c start "" "${url}"`);
  } else if (process.platform === 'darwin') {
    exec(`open "${url}"`);
  } else {
    exec(`xdg-open "${url}"`);
  }
}

function sendFile(res, filePath, method) {
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  const stat = fs.statSync(filePath);
  const cacheControl = filePath.includes(`${path.sep}assets${path.sep}`)
    ? 'public, max-age=31536000, immutable'
    : 'no-cache';

  res.writeHead(200, {
    'Content-Type': contentType,
    'Content-Length': stat.size,
    'Cache-Control': cacheControl,
  });

  if (method === 'HEAD') {
    res.end();
    return;
  }

  const stream = fs.createReadStream(filePath);
  stream.on('error', () => {
    if (!res.headersSent) res.writeHead(500);
    res.end();
  });
  stream.pipe(res);
}

function createAppServer() {
  const indexHtml = path.join(DIST_DIR, 'index.html');

  return http.createServer((req, res) => {
    const method = req.method || 'GET';
    if (method !== 'GET' && method !== 'HEAD') {
      res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Method Not Allowed');
      return;
    }

    let parsedUrl;
    try {
      parsedUrl = new URL(req.url || '/', `http://${HOST}`);
    } catch {
      res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Bad Request');
      return;
    }

    const rawPath = decodeURIComponent(parsedUrl.pathname);
    const lowerPath = rawPath.toLowerCase().replace(/\/+$/, '');

    // Cleanly redirect legacy alias paths to root
    if (
      lowerPath === '/ontadr' ||
      lowerPath === '/ontadr/web' ||
      lowerPath === '/ontadr/web/dist' ||
      lowerPath === '/web/dist'
    ) {
      res.writeHead(302, { Location: `/${parsedUrl.search}` });
      res.end();
      return;
    }
    if (rawPath.toLowerCase().startsWith('/ontadr/')) {
      const stripped = rawPath.slice('/onTADR'.length) || '/';
      res.writeHead(302, { Location: `${stripped}${parsedUrl.search}` });
      res.end();
      return;
    }

    const relPath = rawPath === '/' ? 'index.html' : rawPath.replace(/^\/+/, '');
    const resolved = path.resolve(DIST_DIR, relPath);

    // Prevent path traversal outside web/dist
    if (!resolved.startsWith(DIST_DIR)) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Forbidden');
      return;
    }

    if (fs.existsSync(resolved) && fs.statSync(resolved).isFile()) {
      sendFile(res, resolved, method);
      return;
    }

    // SPA fallback for routes without file extensions
    if (!path.extname(relPath) && fs.existsSync(indexHtml)) {
      sendFile(res, indexHtml, method);
      return;
    }

    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
  });
}

function listenWithFallback(preferredPort, openBrowser) {
  const candidates = Array.from(new Set([preferredPort, 3000, 5173, 4173, 8080, 0]));

  const tryNext = (idx) => {
    if (idx >= candidates.length) {
      console.error('[ERROR] Could not bind any local port.');
      process.exit(1);
    }
    const port = candidates[idx];
    const server = createAppServer();

    server.once('error', (err) => {
      if (err && err.code === 'EADDRINUSE') {
        console.warn(`[WARN] Port ${port} is busy, trying next port...`);
        tryNext(idx + 1);
      } else {
        console.error('[ERROR] Server failed:', err);
        process.exit(1);
      }
    });

    server.listen(port, HOST, () => {
      const addr = server.address();
      const actualPort = typeof addr === 'object' && addr ? addr.port : port;
      const url = `http://localhost:${actualPort}/`;
      console.log('========================================================================');
      console.log('  ON THI TIENG ANH DAU RA — CAMBRIDGE KET STUDIO (Node.js Server)');
      console.log(`  URL : ${url}`);
      console.log(`  IP  : http://${HOST}:${actualPort}/`);
      console.log(`  DIST: ${DIST_DIR}`);
      console.log('  Press Ctrl+C to stop.');
      console.log('========================================================================');
      if (openBrowser) {
        openUrlInBrowser(url);
      }
    });
  };

  tryNext(0);
}

if (!fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
  console.error(`[ERROR] Missing build output at ${DIST_DIR}. Run "npm run build" first.`);
  process.exit(1);
}

const { port, openBrowser } = parseArgs(process.argv.slice(2));
listenWithFallback(port, openBrowser);
