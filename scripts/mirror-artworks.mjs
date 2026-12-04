import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const OUT_DIR = path.join(PUBLIC_DIR, 'artworks');

const MAX_EDGE = Number(process.env.MAX_EDGE || 1600);
const JPEG_QUALITY = Number(process.env.JPEG_QUALITY || 82);
const CONCURRENCY = Number(process.env.CONCURRENCY || 8);

function execAsync(bin, args, timeoutMs = 45000) {
  return new Promise((resolve, reject) => {
    execFile(bin, args, { timeout: timeoutMs, maxBuffer: 1024 * 1024 }, (err, stdout, stderr) => {
      if (err) reject(new Error(`${bin} failed: ${stderr || err.message}`));
      else resolve(stdout);
    });
  });
}

async function downloadFile(url, destPath) {
  await execAsync('curl', [
    '-sS', '-L', '-f',
    '--retry', '2',
    '--retry-delay', '1',
    '--connect-timeout', '12',
    '--max-time', '35',
    '-H', 'User-Agent: LivingFrameMirror/1.0 (CC0 Museum Archival Mirror)',
    '-o', destPath,
    url
  ]);
}

async function optimizeImage(srcPath, dstPath) {
  // Prefer Python Pillow (fast, crisp Lanczos downsampling, baseline JPEG for iPadOS 15 Safari)
  const pyCode = `
import sys
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
src, dst, max_edge, qual = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
im = Image.open(src)
if im.mode not in ('RGB', 'L'):
    im = im.convert('RGB')
elif im.mode == 'L':
    im = im.convert('RGB')
w, h = im.size
if max(w, h) > max_edge:
    im.thumbnail((max_edge, max_edge), Image.Resampling.LANCZOS)
im.save(dst, 'JPEG', quality=qual, optimize=True)
`.trim();
  try {
    await execAsync('python3', ['-c', pyCode, srcPath, dstPath, String(MAX_EDGE), String(JPEG_QUALITY)], 30000);
  } catch {
    // Fallback: keep downloaded JPEG directly if Pillow unavailable
    fs.copyFileSync(srcPath, dstPath);
  }
}

async function mirrorItem(task) {
  const { group, id, urls } = task;
  const dir = path.join(OUT_DIR, group);
  fs.mkdirSync(dir, { recursive: true });
  const finalPath = path.join(dir, `${id}.jpg`);

  if (fs.existsSync(finalPath) && fs.statSync(finalPath).size > 8000) {
    return { status: 'cached', id };
  }

  const tmpPath = path.join(dir, `.tmp_${id}_${Date.now()}.jpg`);
  try {
    let ok = false;
    for (const url of urls) {
      if (!url) continue;
      try {
        await downloadFile(url, tmpPath);
        if (fs.existsSync(tmpPath) && fs.statSync(tmpPath).size > 5000) {
          ok = true;
          break;
        }
      } catch {}
    }
    if (!ok) {
      return { status: 'failed', id };
    }
    await optimizeImage(tmpPath, finalPath);
    return { status: 'downloaded', id };
  } finally {
    try { if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath); } catch {}
  }
}

async function runPool(tasks, workerFn, limit) {
  let idx = 0;
  const results = [];
  let doneCount = 0;

  async function worker() {
    while (idx < tasks.length) {
      const cur = tasks[idx++];
      const res = await workerFn(cur);
      results.push(res);
      doneCount++;
      if (doneCount % 25 === 0 || doneCount === tasks.length) {
        console.log(`Progress: ${doneCount} / ${tasks.length}`);
      }
    }
  }

  const workers = [];
  for (let i = 0; i < Math.min(limit, tasks.length); i++) {
    workers.push(worker());
  }
  await Promise.all(workers);
  return results;
}

async function main() {
  const cnData = JSON.parse(fs.readFileSync(path.join(PUBLIC_DIR, 'data/masterpieces-cn.json'), 'utf8'));
  const westData = JSON.parse(fs.readFileSync(path.join(PUBLIC_DIR, 'data/masterpieces-365.json'), 'utf8'));

  const tasks = [];
  for (const w of cnData.works || []) {
    tasks.push({
      group: 'cn',
      id: w.id,
      urls: [w.src, w.web]
    });
  }
  for (const w of westData.works || []) {
    const urls = [];
    if (w.src) urls.push(w.src);
    if (w.web && w.web !== w.src) urls.push(w.web);
    if (!urls.length && w.img) {
      urls.push(`https://www.artic.edu/iiif/2/${w.img}/full/1686,/0/default.jpg`);
      urls.push(`https://www.artic.edu/iiif/2/${w.img}/full/843,/0/default.jpg`);
    }
    tasks.push({ group: 'west', id: w.id, urls });
  }

  console.log(`Mirroring ${tasks.length} CC0 museum masterpieces (max ${MAX_EDGE}px, q=${JPEG_QUALITY})...`);
  const results = await runPool(tasks, mirrorItem, CONCURRENCY);

  const summary = { cached: 0, downloaded: 0, failed: 0 };
  for (const r of results) summary[r.status] = (summary[r.status] || 0) + 1;
  console.log('Mirror summary:', summary);

  // Measure total mirrored footprint
  let totalBytes = 0;
  for (const group of ['cn', 'west']) {
    const dir = path.join(OUT_DIR, group);
    if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir)) {
      if (f.endsWith('.jpg')) totalBytes += fs.statSync(path.join(dir, f)).size;
    }
  }
  console.log(`Total mirrored artworks size: ${(totalBytes / (1024 * 1024)).toFixed(1)} MB`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
