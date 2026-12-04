import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PUBLIC_DIR = path.join(__dirname, 'public');
const PORT = Number(process.env.PORT || 3456);
const HOST = process.env.HOST || '0.0.0.0';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json; charset=utf-8'
};

function getLanAddresses() {
  const results = [];
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        results.push({ iface: name, address: net.address, url: `http://${net.address}:${PORT}` });
      }
    }
  }
  return results;
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*'
  });
  res.end(JSON.stringify(data));
}

function serveStatic(reqPath, res) {
  let cleanPath = decodeURIComponent(reqPath.split('?')[0]);
  if (cleanPath === '/' || cleanPath === '') cleanPath = '/index.html';

  const safePath = path.normalize(cleanPath).replace(/^(\.\.[/\\])+/, '');
  const fullPath = path.join(PUBLIC_DIR, safePath);

  if (!fullPath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.stat(fullPath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404);
      res.end('Not Found');
      return;
    }
    const ext = path.extname(fullPath).toLowerCase();
    const mime = MIME_TYPES[ext] || 'application/octet-stream';
    const cacheHeader = ext === '.html' || ext === '.js' || ext === '.css'
      ? 'no-cache'
      : 'public, max-age=3600';
    res.writeHead(200, {
      'Content-Type': mime,
      'Cache-Control': cacheHeader
    });
    fs.createReadStream(fullPath).pipe(res);
  });
}

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  if (urlPath === '/api/health') {
    return sendJson(res, 200, { ok: true, service: 'living-frame', host: os.hostname(), time: Date.now() });
  }

  if (urlPath === '/api/info') {
    return sendJson(res, 200, {
      name: '浮生画匣 · 名画呼吸',
      port: PORT,
      hostname: os.hostname(),
      addresses: getLanAddresses()
    });
  }

  serveStatic(req.url || '/', res);
});

server.listen(PORT, HOST, () => {
  const addrs = getLanAddresses();
  console.log('\n  ┌──────────────────────────────────────────────┐');
  console.log('  │         浮生画匣 · 名画呼吸 (365日馆藏)       │');
  console.log('  └──────────────────────────────────────────────┘');
  console.log(`  本机预览:  http://localhost:${PORT}`);
  if (addrs.length > 0) {
    for (const a of addrs) {
      console.log(`  iPad 访问: ${a.url}  (${a.iface})`);
    }
  }
  console.log('  提示: 在 iPad mini 4 的 Safari 打开上方地址 → 分享 → 添加到主屏幕\n');
});
