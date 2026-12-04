import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFile } from 'node:child_process';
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

// Cached now-playing info from macOS music apps
let nowPlayingCache = {
  connected: true,
  playing: false,
  source: null,
  title: '',
  artist: '',
  album: '',
  duration: 0,
  position: 0,
  updatedAt: Date.now()
};
let lastPollAt = 0;
let pollingPromise = null;

function runAppleScript(script) {
  return new Promise((resolve) => {
    execFile('osascript', ['-e', script], { timeout: 1500 }, (err, stdout) => {
      if (err) return resolve('');
      resolve((stdout || '').trim());
    });
  });
}

async function queryMacNowPlaying() {
  const now = Date.now();
  if (now - lastPollAt < 2200) return nowPlayingCache;
  if (pollingPromise) return pollingPromise;

  pollingPromise = (async () => {
    try {
      // Single lightweight AppleScript checking running processes first so it never launches closed apps
      const script = `
set out to ""
tell application "System Events"
  set runningApps to name of every process
end tell

if runningApps contains "Music" then
  try
    tell application "Music"
      if player state is playing then
        set tName to name of current track
        set tArtist to artist of current track
        set tAlbum to album of current track
        set tDur to duration of current track
        set tPos to player position
        return "Music|||" & tName & "|||" & tArtist & "|||" & tAlbum & "|||" & tDur & "|||" & tPos
      end if
    end tell
  end try
end if

if runningApps contains "Spotify" then
  try
    tell application "Spotify"
      if player state is playing then
        set tName to name of current track
        set tArtist to artist of current track
        set tAlbum to album of current track
        set tDur to (duration of current track) / 1000
        set tPos to player position
        return "Spotify|||" & tName & "|||" & tArtist & "|||" & tAlbum & "|||" & tDur & "|||" & tPos
      end if
    end tell
  end try
end if

if runningApps contains "NeteaseMusic" then
  try
    tell application "System Events"
      tell process "NeteaseMusic"
        set winTitle to name of front window
        if winTitle is not "" and winTitle is not "网易云音乐" then
          return "NetEase|||" & winTitle & "||||||0|||0"
        end if
      end tell
    end tell
  end try
end if

if runningApps contains "QQMusic" then
  try
    tell application "System Events"
      tell process "QQMusic"
        set winTitle to name of front window
        if winTitle is not "" and winTitle is not "QQ音乐" then
          return "QQMusic|||" & winTitle & "||||||0|||0"
        end if
      end tell
    end tell
  end try
end if

return ""
      `.trim();

      const raw = await runAppleScript(script);
      lastPollAt = Date.now();

      if (raw && raw.includes('|||')) {
        const parts = raw.split('|||');
        const source = parts[0] || 'Mac';
        let title = (parts[1] || '').trim();
        let artist = (parts[2] || '').trim();
        const album = (parts[3] || '').trim();
        const duration = Number(parts[4]) || 0;
        const position = Number(parts[5]) || 0;

        // Parse "Song - Artist" format from window title if needed
        if (!artist && title.includes(' - ')) {
          const splitIdx = title.lastIndexOf(' - ');
          artist = title.slice(splitIdx + 3).trim();
          title = title.slice(0, splitIdx).trim();
        }

        nowPlayingCache = {
          connected: true,
          playing: Boolean(title),
          source,
          title,
          artist,
          album,
          duration,
          position,
          updatedAt: lastPollAt
        };
      } else {
        nowPlayingCache = {
          connected: true,
          playing: false,
          source: null,
          title: '',
          artist: '',
          album: '',
          duration: 0,
          position: 0,
          updatedAt: lastPollAt
        };
      }
    } catch {
      lastPollAt = Date.now();
    } finally {
      pollingPromise = null;
    }
    return nowPlayingCache;
  })();

  return pollingPromise;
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
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*'
  });
  res.end(body);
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

const server = http.createServer(async (req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    res.end();
    return;
  }

  if (urlPath === '/api/health') {
    return sendJson(res, 200, { ok: true, service: 'living-frame', host: os.hostname(), time: Date.now() });
  }

  if (urlPath === '/api/info') {
    return sendJson(res, 200, {
      name: '浮生画匣 · Living Frame',
      port: PORT,
      hostname: os.hostname(),
      addresses: getLanAddresses()
    });
  }

  if (urlPath === '/api/now-playing') {
    const info = await queryMacNowPlaying();
    return sendJson(res, 200, info);
  }

  serveStatic(req.url || '/', res);
});

server.listen(PORT, HOST, () => {
  const addrs = getLanAddresses();
  console.log('\n  ┌──────────────────────────────────────────────┐');
  console.log('  │         浮生画匣 · Living Frame Server        │');
  console.log('  └──────────────────────────────────────────────┘');
  console.log(`  本机预览:  http://localhost:${PORT}`);
  if (addrs.length > 0) {
    for (const a of addrs) {
      console.log(`  iPad 访问: ${a.url}  (${a.iface})`);
    }
  } else {
    console.log(`  局域网监听: http://<你的Mac局域网IP>:${PORT}`);
  }
  console.log('  提示: 在 iPad mini 4 的 Safari 打开上方地址 → 分享 → 添加到主屏幕\n');
});
