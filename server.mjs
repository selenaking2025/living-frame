import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PUBLIC_DIR = path.join(__dirname, 'public');
const CACHE_DIR = path.join(__dirname, '.cache', 'artworks');
const PORT = Number(process.env.PORT || 3456);
const HOST = process.env.HOST || '0.0.0.0';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json; charset=utf-8'
};

// Index artwork URLs from both catalogs so /artworks/<group>/<id>.jpg transparently caches on Mac SSD!
const ARTWORK_URL_MAP = new Map();
function loadCatalogMaps() {
  try {
    const cn = JSON.parse(fs.readFileSync(path.join(PUBLIC_DIR, 'data/masterpieces-cn.json'), 'utf8'));
    for (const w of cn.works || []) {
      ARTWORK_URL_MAP.set(`cn/${w.id}`, [w.src, w.web].filter(Boolean));
    }
  } catch {}
  try {
    const west = JSON.parse(fs.readFileSync(path.join(PUBLIC_DIR, 'data/masterpieces-365.json'), 'utf8'));
    for (const w of west.works || []) {
      const urls = [w.src, w.web].filter(Boolean);
      if (!urls.length && w.img) {
        urls.push(`https://www.artic.edu/iiif/2/${w.img}/full/1686,/0/default.jpg`);
      }
      ARTWORK_URL_MAP.set(`west/${w.id}`, urls);
    }
  } catch {}
}
loadCatalogMaps();

const inflightDownloads = new Map();

function curlDownload(url, dest) {
  return new Promise((resolve, reject) => {
    execFile('curl', ['-sS', '-L', '-f', '--connect-timeout', '10', '--max-time', '25', '-o', dest, url], (err) => {
      if (err) reject(err);
      else resolve();
    });
  });
}

async function fetchToLocalCache(group, id) {
  const key = `${group}/${id}`;
  const urls = ARTWORK_URL_MAP.get(key);
  if (!urls || !urls.length) return null;

  const dir = path.join(CACHE_DIR, group);
  fs.mkdirSync(dir, { recursive: true });
  const cachePath = path.join(dir, `${id}.jpg`);
  if (fs.existsSync(cachePath) && fs.statSync(cachePath).size > 5000) {
    return cachePath;
  }

  if (inflightDownloads.has(key)) return inflightDownloads.get(key);

  const p = (async () => {
    const tmp = path.join(dir, `.tmp_${id}_${Date.now()}.jpg`);
    try {
      for (const u of urls) {
        try {
          await curlDownload(u, tmp);
          if (fs.existsSync(tmp) && fs.statSync(tmp).size > 5000) {
            fs.renameSync(tmp, cachePath);
            return cachePath;
          }
        } catch {}
      }
      return null;
    } finally {
      try { if (fs.existsSync(tmp)) fs.unlinkSync(tmp); } catch {}
      inflightDownloads.delete(key);
    }
  })();

  inflightDownloads.set(key, p);
  return p;
}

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

function streamFile(fullPath, res, immutable = false) {
  const ext = path.extname(fullPath).toLowerCase();
  const mime = MIME_TYPES[ext] || 'application/octet-stream';
  const cacheHeader = immutable
    ? 'public, max-age=31536000, immutable'
    : ext === '.html' || ext === '.js' || ext === '.css'
    ? 'no-cache'
    : 'public, max-age=3600';
  res.writeHead(200, {
    'Content-Type': mime,
    'Cache-Control': cacheHeader
  });
  fs.createReadStream(fullPath).pipe(res);
}

async function handleArtworkRequest(urlPath, res) {
  const m = urlPath.match(/^\/artworks\/(cn|west)\/(\d+)\.jpg$/);
  if (!m) {
    res.writeHead(404);
    res.end('Not Found');
    return;
  }
  const [, group, id] = m;

  // 1. Check pre-mirrored public/artworks first
  const publicPath = path.join(PUBLIC_DIR, 'artworks', group, `${id}.jpg`);
  if (fs.existsSync(publicPath)) {
    return streamFile(publicPath, res, true);
  }

  // 2. Check or populate Mac local SSD cache (.cache/artworks)
  const cached = await fetchToLocalCache(group, id);
  if (cached) {
    return streamFile(cached, res, true);
  }

  res.writeHead(404);
  res.end('Artwork unavailable');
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
    streamFile(fullPath, res, false);
  });
}

const server = http.createServer(async (req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  if (urlPath === '/api/health') {
    return sendJson(res, 200, { ok: true, service: 'living-frame', host: os.hostname(), time: Date.now() });
  }

  if (urlPath === '/api/info') {
    return sendJson(res, 200, {
      name: '浮生画匣 · 名画呼吸（中西双馆）',
      port: PORT,
      hostname: os.hostname(),
      addresses: getLanAddresses()
    });
  }

  if (urlPath.startsWith('/artworks/')) {
    return handleArtworkRequest(urlPath, res);
  }

  serveStatic(req.url || '/', res);
});

server.listen(PORT, HOST, () => {
  const addrs = getLanAddresses();
  console.log('\n  ┌──────────────────────────────────────────────┐');
  console.log('  │      浮生画匣 · 名画呼吸（中国/西方双馆）     │');
  console.log('  └──────────────────────────────────────────────┘');
  console.log(`  本机预览:  http://localhost:${PORT}`);
  if (addrs.length > 0) {
    for (const a of addrs) {
      console.log(`  iPad 访问: ${a.url}  (${a.iface})`);
    }
  }
  console.log('  提示: 在 iPad mini 4 的 Safari 打开上方地址 → 分享 → 添加到主屏幕\n');
});
