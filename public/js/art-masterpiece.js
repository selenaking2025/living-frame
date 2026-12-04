(function () {
  window.LF = window.LF || {};

  const STORAGE_HALL_KEY = 'lf_masterpiece_hall_v1';
  const STORAGE_STYLE_KEY = 'lf_masterpiece_style_v2';
  const STORAGE_FIT_KEY = 'lf_masterpiece_fit_v1';

  const IIIF_BASE = 'https://www.artic.edu/iiif/2';

  // Instant built-in Chinese & Western seeds before JSON manifests finish loading
  const FALLBACK_CN = [
    { day: 1, id: 136950, cat: 'cn', src: 'https://openaccess-cdn.clevelandart.org/1961.421/1961.421_print.jpg', web: 'https://openaccess-cdn.clevelandart.org/1961.421/1961.421_web.jpg', t: 'Scholar Reclining and Watching Rising Clouds', tc: '坐看云起图', a: 'Ma Lin', ac: '马麟', dy: '南宋', y: '1256', med: '绢本水墨团扇', d: '25.1 × 25.3 cm', w: 3400, h: 2821, m: ['cloudy', 'fog', 'clear'], p: '行到水穷处，坐看云起时。', pa: '唐·王维', mus: '克利夫兰艺术博物馆 · CC0' },
    { day: 2, id: 160128, cat: 'cn', src: 'https://openaccess-cdn.clevelandart.org/1970.2/1970.2_print.jpg', web: 'https://openaccess-cdn.clevelandart.org/1970.2/1970.2_web.jpg', t: 'Drinking in the Moonlight', tc: '月下把杯图', a: 'Ma Yuan', ac: '马远', dy: '南宋', y: '1190–1225', med: '绢本水墨册页', d: '24.8 × 26.2 cm', w: 3400, h: 3100, m: ['night', 'clear'], p: '举杯邀明月，对影成三人。', pa: '唐·李白', mus: '克利夫兰艺术博物馆 · CC0' }
  ];

  const FALLBACK_WEST = [
    { day: 1, id: 20684, cat: 'west', img: 'f8fd76e9-c396-5678-36ed-6a348c904d27', t: 'Paris Street; Rainy Day', tc: '雨中的巴黎街道', a: 'Gustave Caillebotte', ac: '古斯塔夫·卡耶博特', y: '1877', d: '212.2 × 276.2 cm', w: 3000, h: 2300, m: ['rain', 'cloudy'] },
    { day: 2, id: 14620, cat: 'west', img: 'b0effb1c-ff23-bbaa-f809-9fd94e31c1a0', t: 'Cliff Walk at Pourville', tc: '普尔维尔悬崖漫步', a: 'Claude Monet', ac: '克劳德·莫奈', y: '1882', d: '66.5 × 82.3 cm', w: 3000, h: 2400, m: ['clear'] }
  ];

  function buildCandidateUrls(piece) {
    const group = piece.cat === 'cn' ? 'cn' : 'west';
    const urls = ['./artworks/' + group + '/' + piece.id + '.jpg'];
    if (group === 'cn') {
      if (piece.src) urls.push(piece.src);
      if (piece.web && piece.web !== piece.src) urls.push(piece.web);
    } else if (piece.img) {
      urls.push(IIIF_BASE + '/' + piece.img + '/full/1686,/0/default.jpg');
      urls.push(IIIF_BASE + '/' + piece.img + '/full/843,/0/default.jpg');
    }
    return urls;
  }

  // Deterministically interleave Chinese (146) + Western (219) into a unified 365-day seasonal exhibition
  function buildMixed365(cnList, westList) {
    if (!cnList.length) return westList;
    if (!westList.length) return cnList;
    const out = [];
    const target = 365;
    let ci = 0;
    let wi = 0;
    // Pattern: 2 Chinese, 3 Western -> 146 Chinese + 219 Western = exact 365!
    for (let i = 0; i < target; i++) {
      const wantCn = (i % 5 === 0 || i % 5 === 2) && ci < cnList.length;
      if (wantCn) {
        out.push(Object.assign({}, cnList[ci++], { mixDay: i + 1 }));
      } else if (wi < westList.length) {
        out.push(Object.assign({}, westList[wi++], { mixDay: i + 1 }));
      } else if (ci < cnList.length) {
        out.push(Object.assign({}, cnList[ci++], { mixDay: i + 1 }));
      }
    }
    return out;
  }

  function createMasterpieceArt() {
    // Museum halls: 'mix' (中西合璧 365 日) | 'cn' (中国历代名画馆) | 'west' (西方世界名画馆)
    let hallMode = 'mix';
    // Modes: 'daily365' (每日一画+实时光影) | 'weather365' (按实时天象换画)
    let styleMode = 'daily365';
    // Framing: 'gallery' (完整原画装裱) | 'immersive' (满屏沉浸裁切)
    let fitMode = 'gallery';
    let dayOffset = 0;

    try {
      const savedHall = localStorage.getItem(STORAGE_HALL_KEY);
      if (savedHall === 'cn' || savedHall === 'west' || savedHall === 'mix') hallMode = savedHall;
      const savedStyle = localStorage.getItem(STORAGE_STYLE_KEY);
      if (savedStyle === 'daily365' || savedStyle === 'weather365') styleMode = savedStyle;
      const savedFit = localStorage.getItem(STORAGE_FIT_KEY);
      if (savedFit === 'gallery' || savedFit === 'immersive') fitMode = savedFit;
    } catch (e) {}

    let cnCatalog = FALLBACK_CN;
    let westCatalog = FALLBACK_WEST;
    let mixedCatalog = buildMixed365(cnCatalog, westCatalog);
    const readyListeners = [];

    function rebuildMix() {
      mixedCatalog = buildMixed365(cnCatalog, westCatalog);
      for (let i = 0; i < readyListeners.length; i++) {
        try { readyListeners[i](); } catch (e) {}
      }
    }

    fetch('./data/masterpieces-cn.json')
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (data && Array.isArray(data.works) && data.works.length > 0) {
          cnCatalog = data.works.map(function (w) { return Object.assign({ cat: 'cn' }, w); });
          rebuildMix();
        }
      })
      .catch(function () {});

    fetch('./data/masterpieces-365.json')
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (data && Array.isArray(data.works) && data.works.length > 0) {
          westCatalog = data.works.map(function (w) { return Object.assign({ cat: 'west' }, w); });
          rebuildMix();
        }
      })
      .catch(function () {});

    function getActiveCatalog() {
      if (hallMode === 'cn') return cnCatalog;
      if (hallMode === 'west') return westCatalog;
      return mixedCatalog;
    }

    const imgCache = {};
    const rand = window.LF.almanac.mulberry32(1889);

    const rainDrops = [];
    for (let i = 0; i < 90; i++) {
      rainDrops.push({ x: rand(), y: rand(), len: 0.025 + rand() * 0.038, speed: 0.65 + rand() * 0.55 });
    }
    const snowFlakes = [];
    for (let i = 0; i < 80; i++) {
      snowFlakes.push({ x: rand(), y: rand(), r: 1.1 + rand() * 2.1, speed: 0.04 + rand() * 0.055, phase: rand() * 6.28 });
    }
    const dustMotes = [];
    for (let i = 0; i < 30; i++) {
      dustMotes.push({ x: 0.08 + rand() * 0.84, y: 0.1 + rand() * 0.72, r: 0.9 + rand() * 1.5, phase: rand() * 6.28 });
    }

    let linenTile = null;
    function getLinenTile() {
      if (linenTile) return linenTile;
      const c = document.createElement('canvas');
      c.width = 96;
      c.height = 96;
      const g = c.getContext('2d');
      const r = window.LF.almanac.mulberry32(5512);
      for (let y = 0; y < 96; y += 3) {
        g.fillStyle = 'rgba(255,250,240,0.024)';
        g.fillRect(0, y, 96, 1);
      }
      for (let x = 0; x < 96; x += 3) {
        g.fillStyle = 'rgba(0,0,0,0.028)';
        g.fillRect(x, 0, 1, 96);
      }
      for (let i = 0; i < 200; i++) {
        g.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.026)' : 'rgba(0,0,0,0.03)';
        g.fillRect(r() * 96, r() * 96, 1.4, 1.4);
      }
      linenTile = c;
      return c;
    }

    // Same-origin zero-VPN mirror first, with graceful automatic fallback to CC0 museum CDN
    function ensureImage(piece) {
      const cacheKey = (piece.cat || 'west') + '-' + piece.id;
      let entry = imgCache[cacheKey];
      if (entry) return entry;

      const urls = buildCandidateUrls(piece);
      const img = new Image();
      img.referrerPolicy = 'no-referrer';
      entry = { img, loaded: false, failed: false, urlIdx: 0, urls, isMirrored: true };
      imgCache[cacheKey] = entry;

      img.onload = function () {
        entry.loaded = true;
        entry.isMirrored = entry.urlIdx === 0;
      };
      img.onerror = function () {
        entry.urlIdx += 1;
        if (entry.urlIdx < entry.urls.length) {
          img.src = entry.urls[entry.urlIdx];
        } else {
          entry.failed = true;
        }
      };
      img.src = urls[0];
      return entry;
    }

    function pickTargetMood(weather) {
      const cond = weather.condition;
      const h = weather.hour;
      if (cond === 'snow') return 'snow';
      if (cond === 'storm') return 'storm';
      if (cond === 'rain' || cond === 'heavy_rain') return 'rain';
      if (cond === 'fog' || (h >= 5 && h < 8)) return 'fog';
      if (h >= 19.5 || h < 5) return 'night';
      if (h >= 16.5 && h < 19.5) return 'dusk';
      if (cond === 'cloudy' || cond === 'partly_cloudy') return 'cloudy';
      return 'clear';
    }

    function pickPainting(almanac, weather) {
      const list = getActiveCatalog();
      const total = list.length;
      const dayIdx = ((almanac.dayOfYear - 1 + dayOffset) % total + total) % total;

      if (styleMode === 'weather365') {
        const mood = pickTargetMood(weather);
        const matches = list.filter(function (w) {
          return w.m && w.m.indexOf(mood) !== -1;
        });
        if (matches.length > 0) {
          const idx = ((almanac.dayOfYear - 1 + dayOffset) % matches.length + matches.length) % matches.length;
          const picked = matches[idx];
          const slotNum = hallMode === 'mix' ? (picked.mixDay || idx + 1) : (picked.day || idx + 1);
          return { piece: picked, slotNumber: slotNum, totalCount: total, matchedMood: mood, hall: hallMode };
        }
      }

      const piece = list[dayIdx];
      const slotNum = hallMode === 'mix' ? (piece.mixDay || dayIdx + 1) : (piece.day || dayIdx + 1);
      return { piece, slotNumber: slotNum, totalCount: total, matchedMood: null, hall: hallMode };
    }

    function resolveQuoteForPiece(piece, almanac, weather) {
      const ch = window.LF.quotes ? window.LF.quotes.getChannel() : 'auto';
      // When in smart auto mode and viewing a Chinese masterpiece, use its exact tailored classical poem!
      if (ch === 'auto' && piece.cat === 'cn' && piece.p) {
        return { text: piece.p, source: piece.pa || (piece.dy + '·' + piece.ac) };
      }
      if (window.LF.quotes) {
        return window.LF.quotes.getQuote({
          workId: 'masterpiece',
          condition: weather.condition,
          hour: weather.hour,
          dateKey: almanac.dateKey + '-' + dayOffset + '-' + piece.id,
          almanacVerse: almanac.verse
        });
      }
      return { text: almanac.verse.line, source: almanac.verse.author };
    }

    function applyLivingAtmosphere(ctx, rect, fullW, fullH, t, dt, weather) {
      const cond = weather.condition;
      const hour = weather.hour;
      const isNight = hour >= 19.2 || hour < 5.8;
      const isDusk = hour >= 16.5 && hour < 19.2;
      const isDawn = hour >= 5.8 && hour < 8.5;

      ctx.save();
      ctx.beginPath();
      ctx.rect(rect.x, rect.y, rect.w, rect.h);
      ctx.clip();

      if (isDusk) {
        const sun = ctx.createLinearGradient(rect.x, rect.y, rect.x + rect.w, rect.y + rect.h);
        sun.addColorStop(0, 'rgba(255, 194, 118, 0.16)');
        sun.addColorStop(0.55, 'rgba(244, 162, 97, 0.05)');
        sun.addColorStop(1, 'rgba(42, 26, 48, 0.14)');
        ctx.fillStyle = sun;
        ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
      } else if (isDawn) {
        const dawn = ctx.createLinearGradient(rect.x, rect.y, rect.x + rect.w, rect.y + rect.h);
        dawn.addColorStop(0, 'rgba(255, 224, 198, 0.14)');
        dawn.addColorStop(1, 'rgba(130, 162, 206, 0.09)');
        ctx.fillStyle = dawn;
        ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
      } else if (isNight) {
        const pulse = 1 + Math.sin(t * 0.5) * 0.04;
        const cx = rect.x + rect.w * 0.5;
        const cy = rect.y + rect.h * 0.44;
        const maxR = Math.max(rect.w, rect.h) * 0.85 * pulse;
        const spot = ctx.createRadialGradient(cx, cy, maxR * 0.18, cx, cy, maxR);
        spot.addColorStop(0, 'rgba(255, 232, 188, 0.06)');
        spot.addColorStop(0.6, 'rgba(14, 18, 28, 0.10)');
        spot.addColorStop(1, 'rgba(8, 12, 22, 0.40)');
        ctx.fillStyle = spot;
        ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
      }

      const sheenX = rect.x + rect.w * (0.28 + 0.18 * Math.sin(t * 0.18));
      const sheen = ctx.createLinearGradient(sheenX - rect.w * 0.3, rect.y, sheenX + rect.w * 0.3, rect.y + rect.h);
      sheen.addColorStop(0, 'rgba(255, 255, 255, 0)');
      sheen.addColorStop(0.5, 'rgba(255, 252, 244, ' + (isNight ? 0.032 : 0.05) + ')');
      sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = sheen;
      ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
      ctx.restore();

      const pInt = typeof weather.precipIntensity === 'number' && weather.precipIntensity > 0 ? weather.precipIntensity : 0.6;
      if (cond === 'rain' || cond === 'heavy_rain' || cond === 'storm') {
        const rCount = Math.max(16, Math.min(rainDrops.length, Math.round(rainDrops.length * pInt)));
        ctx.save();
        ctx.strokeStyle = isNight
          ? 'rgba(210, 226, 245, ' + (0.14 + pInt * 0.2) + ')'
          : 'rgba(232, 240, 248, ' + (0.18 + pInt * 0.2) + ')';
        ctx.lineWidth = 0.8 + pInt * 0.35;
        ctx.beginPath();
        for (let i = 0; i < rCount; i++) {
          const d = rainDrops[i];
          d.y += d.speed * dt * (1.05 + pInt * 0.55);
          d.x -= d.speed * dt * 0.2;
          if (d.y > 1) { d.y = -0.04; d.x = Math.random() * 1.15; }
          if (d.x < -0.1) d.x += 1.2;
          ctx.moveTo(d.x * fullW, d.y * fullH);
          ctx.lineTo(d.x * fullW - d.len * fullH * 0.16, d.y * fullH + d.len * fullH);
        }
        ctx.stroke();
        ctx.restore();
      } else if (cond === 'snow') {
        const sCount = Math.max(18, Math.min(snowFlakes.length, Math.round(snowFlakes.length * Math.max(0.35, pInt))));
        ctx.save();
        for (let i = 0; i < sCount; i++) {
          const sf = snowFlakes[i];
          sf.y += sf.speed * dt;
          sf.x += Math.sin(t * 0.8 + sf.phase) * 0.014 * dt;
          if (sf.y > 1.02) { sf.y = -0.02; sf.x = Math.random(); }
          ctx.fillStyle = 'rgba(255, 255, 255, 0.68)';
          ctx.beginPath();
          ctx.arc(sf.x * fullW, sf.y * fullH, sf.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else if (cond === 'fog') {
        ctx.save();
        const drift = ((t * 0.01) % 1) * fullW;
        const mg = ctx.createRadialGradient(drift, fullH * 0.45, 20, drift, fullH * 0.45, fullW * 0.72);
        mg.addColorStop(0, 'rgba(242, 244, 246, 0.18)');
        mg.addColorStop(1, 'rgba(242, 244, 246, 0)');
        ctx.fillStyle = mg;
        ctx.fillRect(0, 0, fullW, fullH);
        ctx.restore();
      } else if (isDusk || isDawn || cond === 'clear') {
        ctx.save();
        for (let i = 0; i < dustMotes.length; i++) {
          const dm = dustMotes[i];
          const a = 0.06 + 0.20 * Math.max(0, Math.sin(t * 1.1 + dm.phase));
          ctx.fillStyle = 'rgba(255, 248, 224, ' + a + ')';
          const mx = (dm.x + Math.sin(t * 0.25 + dm.phase) * 0.015) * fullW;
          const my = (dm.y + Math.cos(t * 0.2 + dm.phase) * 0.015) * fullH;
          ctx.beginPath();
          ctx.arc(mx, my, dm.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    function drawDynastySeal(ctx, sx, sy, size, dynasty) {
      const char = dynasty ? dynasty[dynasty.length - 1] : '画';
      ctx.save();
      ctx.fillStyle = '#AE3526';
      ctx.fillRect(sx, sy, size, size);
      ctx.strokeStyle = 'rgba(248, 238, 224, 0.7)';
      ctx.lineWidth = 1;
      ctx.strokeRect(sx + 2, sy + 2, size - 4, size - 4);
      ctx.fillStyle = '#F7EFE2';
      ctx.font = '600 ' + Math.round(size * 0.56) + 'px "Songti SC", "STSong", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(char, sx + size / 2, sy + size / 2 + 0.5);
      ctx.restore();
    }

    function drawGalleryWall(ctx, w, h, weather, isChinese) {
      const hour = weather.hour;
      const isNight = hour >= 19.2 || hour < 5.8;
      const isDusk = hour >= 16.5 && hour < 19.2;

      // Subtle warm silk-mount tone for Chinese scrolls vs limestone wall for Western oils
      const wallTop = isNight ? '#15171C' : isDusk ? '#26211F' : isChinese ? '#EDE7D9' : '#EAE4D8';
      const wallBot = isNight ? '#0E1014' : isDusk ? '#1B1716' : isChinese ? '#E0D7C5' : '#DDD6C7';
      const wallGrad = ctx.createLinearGradient(0, 0, 0, h);
      wallGrad.addColorStop(0, wallTop);
      wallGrad.addColorStop(1, wallBot);
      ctx.fillStyle = wallGrad;
      ctx.fillRect(0, 0, w, h);

      const pat = ctx.createPattern(getLinenTile(), 'repeat');
      if (pat) {
        ctx.fillStyle = pat;
        ctx.fillRect(0, 0, w, h);
      }

      const cone = ctx.createRadialGradient(w * 0.5, h * 0.04, 10, w * 0.5, h * 0.36, Math.max(w, h) * 0.72);
      cone.addColorStop(0, isNight ? 'rgba(255, 236, 198, 0.14)' : 'rgba(255, 253, 246, 0.42)');
      cone.addColorStop(0.55, isNight ? 'rgba(255, 230, 185, 0.03)' : 'rgba(255, 250, 240, 0.08)');
      cone.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = cone;
      ctx.fillRect(0, 0, w, h);

      return { isNight, isDusk };
    }

    function formatMetadataLines(piece) {
      if (piece.cat === 'cn') {
        const title = '《' + piece.tc + '》';
        const parts = [];
        if (piece.dy) parts.push(piece.dy);
        if (piece.ac) parts.push(piece.ac);
        if (piece.med) parts.push(piece.med);
        if (piece.d) parts.push(piece.d);
        return { title, meta: parts.join(' · '), hallTag: '中国历代馆' };
      }
      const title = piece.tc ? '《' + piece.tc + '》' : piece.t;
      const artistName = piece.ac ? piece.ac + ' (' + piece.a + ')' : piece.a;
      const parts = [artistName];
      if (piece.y) parts.push(piece.y);
      if (piece.d) parts.push(piece.d);
      return { title, meta: parts.join(' · '), hallTag: '西方馆藏' };
    }

    function drawImmersivePlacard(ctx, w, h, piece, slotInfo, quote) {
      const info = formatMetadataLines(piece);
      ctx.save();
      const grad = ctx.createLinearGradient(0, h * 0.65, 0, h);
      grad.addColorStop(0, 'rgba(12, 14, 18, 0)');
      grad.addColorStop(0.5, 'rgba(12, 14, 18, 0.58)');
      grad.addColorStop(1, 'rgba(12, 14, 18, 0.88)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, h * 0.65, w, h * 0.35);

      const minD = Math.min(w, h);
      const padX = Math.round(minD * 0.052);
      const padY = Math.round(minD * 0.042);
      const maxW = w - padX * 2 - (piece.cat === 'cn' ? 36 : 0);
      let yCursor = h - padY;

      const metaSize = Math.max(10, Math.round(minD * 0.017));
      ctx.font = '400 ' + metaSize + 'px -apple-system, "PingFang SC", sans-serif';
      ctx.fillStyle = 'rgba(222, 216, 206, 0.78)';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText(info.meta, padX, yCursor);
      yCursor -= metaSize * 1.55;

      const titleSize = Math.max(13, Math.round(minD * 0.024));
      ctx.font = '500 ' + titleSize + 'px "Songti SC", "STSong", serif';
      ctx.fillStyle = 'rgba(250, 246, 238, 0.96)';
      let trimTitle = info.title;
      while (trimTitle.length > 10 && ctx.measureText(trimTitle).width > maxW) {
        trimTitle = trimTitle.slice(0, -2) + '…';
      }
      ctx.fillText(trimTitle, padX, yCursor);
      yCursor -= titleSize * 1.55;

      const qSize = Math.max(12, Math.round(minD * 0.0215));
      ctx.font = '400 ' + qSize + 'px "Songti SC", "STSong", Georgia, serif';
      ctx.fillStyle = 'rgba(246, 240, 228, 0.86)';
      const qStr = '“' + quote.text + '” — ' + quote.source;
      let qTrim = qStr;
      while (qTrim.length > 14 && ctx.measureText(qTrim).width > maxW) {
        qTrim = qTrim.slice(0, -2) + '…';
      }
      ctx.fillText(qTrim, padX, yCursor);

      if (piece.cat === 'cn' && piece.dy) {
        drawDynastySeal(ctx, w - padX - 24, h - padY - 26, 24, piece.dy);
      }

      const badge = 'NO. ' + String(slotInfo.slotNumber).padStart(3, '0') + ' / ' + slotInfo.totalCount + ' · ' + info.hallTag;
      ctx.font = '500 ' + Math.max(9, Math.round(minD * 0.0145)) + 'px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = 'rgba(246, 238, 222, 0.68)';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(badge, padX, Math.round(minD * 0.04));
      ctx.restore();
    }

    function renderGalleryFraming(ctx, w, h, img, piece, slotInfo, weather, quote, t, dt) {
      const isCn = piece.cat === 'cn';
      const { isNight, isDusk } = drawGalleryWall(ctx, w, h, weather, isCn);

      const minD = Math.min(w, h);
      const padX = Math.round(w * 0.068);
      const topZone = Math.round(h * 0.062);
      const plaqueZone = Math.round(h * 0.235);
      const availW = w - padX * 2;
      const availH = h - topZone - plaqueZone;

      const iw = img.naturalWidth;
      const ih = img.naturalHeight;
      const scale = Math.min(availW / iw, availH / ih);
      const dw = Math.round(iw * scale);
      const dh = Math.round(ih * scale);
      const dx = Math.round((w - dw) * 0.5);
      const dy = Math.round(topZone + (availH - dh) * 0.5);

      // Authentic museum drop shadow + silk-scroll / walnut micro-frame
      ctx.save();
      ctx.shadowColor = isNight ? 'rgba(0, 0, 0, 0.72)' : 'rgba(28, 22, 16, 0.28)';
      ctx.shadowBlur = Math.round(minD * 0.045);
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = Math.round(minD * 0.018);
      ctx.fillStyle = isNight ? '#1E1A16' : isCn ? '#5C4A38' : '#3A3128';
      ctx.fillRect(dx - 5, dy - 5, dw + 10, dh + 10);
      ctx.restore();

      ctx.strokeStyle = isNight ? 'rgba(198, 166, 108, 0.42)' : 'rgba(176, 146, 92, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(dx - 1.5, dy - 1.5, dw + 3, dh + 3);

      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, dx, dy, dw, dh);
      ctx.restore();

      applyLivingAtmosphere(ctx, { x: dx, y: dy, w: dw, h: dh }, w, h, t, dt, weather);

      // Archival Museum Wall Label cleanly below the painting
      const info = formatMetadataLines(piece);
      const inkMain = isNight || isDusk ? 'rgba(244, 238, 228, 0.94)' : '#23201C';
      const inkSub = isNight || isDusk ? 'rgba(192, 184, 172, 0.72)' : '#6B645A';
      const accent = isNight || isDusk ? '#D8A262' : '#A63E2E';

      const labelX = Math.max(padX, Math.min(dx, w * 0.14));
      const labelRight = w - labelX;
      const sealReserve = isCn ? 34 : 0;
      const labelMaxW = Math.max(180, labelRight - labelX - sealReserve);
      const labelTop = dy + dh + Math.round(minD * 0.038);

      ctx.save();
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';

      const tagSize = Math.max(10, Math.round(minD * 0.0155));
      ctx.font = '500 ' + tagSize + 'px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = accent;
      const dayTag =
        'NO. ' + String(slotInfo.slotNumber).padStart(3, '0') + ' / ' + slotInfo.totalCount +
        ' · ' + info.hallTag +
        (slotInfo.matchedMood ? ' · 气象联动' : ' · 每日馆藏') +
        (dayOffset !== 0 ? ' (漫游)' : '');
      ctx.fillText(dayTag, labelX, labelTop);

      const titleSize = Math.max(14, Math.round(minD * 0.025));
      ctx.font = '500 ' + titleSize + 'px "Songti SC", "STSong", Georgia, serif';
      ctx.fillStyle = inkMain;
      let displayTitle = info.title;
      while (displayTitle.length > 10 && ctx.measureText(displayTitle).width > labelMaxW) {
        displayTitle = displayTitle.slice(0, -2) + '…';
      }
      ctx.fillText(displayTitle, labelX, labelTop + tagSize * 1.55);

      const metaSize = Math.max(11, Math.round(minD * 0.0175));
      ctx.font = '400 ' + metaSize + 'px -apple-system, "PingFang SC", sans-serif';
      ctx.fillStyle = inkSub;
      let trimMeta = info.meta;
      while (trimMeta.length > 14 && ctx.measureText(trimMeta).width > labelMaxW) {
        trimMeta = trimMeta.slice(0, -2) + '…';
      }
      ctx.fillText(trimMeta, labelX, labelTop + tagSize * 1.55 + titleSize * 1.38);

      // Carved red dynasty seal for Chinese masterpieces!
      if (isCn && piece.dy) {
        drawDynastySeal(ctx, labelRight - 26, labelTop + tagSize * 1.55, 26, piece.dy);
      }

      const qY = labelTop + tagSize * 1.55 + titleSize * 1.38 + metaSize * 2.15;
      if (qY + metaSize * 1.8 < h - 6) {
        ctx.strokeStyle = isNight || isDusk ? 'rgba(255,255,255,0.14)' : 'rgba(40,34,26,0.14)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(labelX, qY - 6);
        ctx.lineTo(labelX + Math.min(48, labelMaxW * 0.25), qY - 6);
        ctx.stroke();

        const qSize = Math.max(11, Math.round(minD * 0.019));
        ctx.font = '400 ' + qSize + 'px "Songti SC", "STSong", Georgia, serif';
        ctx.fillStyle = inkSub;
        const qFull = '“' + quote.text + '” — ' + quote.source;
        let qTrim = qFull;
        while (qTrim.length > 14 && ctx.measureText(qTrim).width > (labelRight - labelX)) {
          qTrim = qTrim.slice(0, -2) + '…';
        }
        ctx.fillText(qTrim, labelX, qY + 4);
      }
      ctx.restore();
    }

    function renderLoadingOrOffline(ctx, w, h, piece, slotInfo, weather, failed, t) {
      const info = formatMetadataLines(piece);
      const { isNight, isDusk } = drawGalleryWall(ctx, w, h, weather, piece.cat === 'cn');
      const inkMain = isNight || isDusk ? 'rgba(244, 238, 228, 0.88)' : '#23201C';
      const inkSub = isNight || isDusk ? 'rgba(192, 184, 172, 0.65)' : '#6B645A';
      const minD = Math.min(w, h);

      const fw = Math.round(w * 0.68);
      const fh = Math.round(h * 0.44);
      const fx = Math.round((w - fw) * 0.5);
      const fy = Math.round(h * 0.22);

      ctx.save();
      ctx.strokeStyle = isNight || isDusk ? 'rgba(216, 198, 166, 0.22)' : 'rgba(48, 40, 32, 0.18)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(fx, fy, fw, fh);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = inkMain;
      ctx.font = '500 ' + Math.max(14, Math.round(minD * 0.024)) + 'px "Songti SC", "STSong", serif';
      ctx.globalAlpha = failed ? 0.85 : 0.55 + 0.35 * Math.sin(t * 2.4);
      ctx.fillText(
        failed ? '图片暂时加载失败，可左右滑动切换或检查网络' : '正在调取高清真迹…',
        w * 0.5,
        fy + fh * 0.42
      );

      ctx.globalAlpha = 0.82;
      ctx.fillStyle = inkSub;
      ctx.font = '400 ' + Math.max(11, Math.round(minD * 0.018)) + 'px -apple-system, "PingFang SC", sans-serif';
      ctx.fillText((info.title + ' · ' + (piece.ac || piece.a)).slice(0, 42), w * 0.5, fy + fh * 0.56);
      ctx.fillText(
        'NO. ' + String(slotInfo.slotNumber).padStart(3, '0') + ' / ' + slotInfo.totalCount + ' · ' + info.hallTag,
        w * 0.5,
        fy + fh * 0.68
      );
      ctx.restore();
    }

    let lastT = 0;

    function render(ctx, w, h, t, env) {
      const dt = lastT ? Math.min(0.05, t - lastT) : 0.016;
      lastT = t;

      const weather = env.weather;
      const almanac = env.almanac;
      const slotInfo = pickPainting(almanac, weather);
      const piece = slotInfo.piece;
      const quote = resolveQuoteForPiece(piece, almanac, weather);
      const entry = ensureImage(piece);

      if (entry.loaded && entry.img.naturalWidth > 0) {
        if (fitMode === 'gallery') {
          renderGalleryFraming(ctx, w, h, entry.img, piece, slotInfo, weather, quote, t, dt);
        } else {
          const zoom = 1.015 + 0.015 * Math.sin(t * 0.14);
          const panX = Math.sin(t * 0.09) * 6;
          const panY = Math.cos(t * 0.07) * 5;
          const iw = entry.img.naturalWidth;
          const ih = entry.img.naturalHeight;
          const scale = Math.max(w / iw, h / ih) * zoom;
          const dw = iw * scale;
          const dh = ih * scale;
          const dx = (w - dw) * 0.5 + panX;
          const dy = (h - dh) * 0.5 + panY;

          ctx.save();
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(entry.img, dx, dy, dw, dh);
          ctx.restore();

          applyLivingAtmosphere(ctx, { x: 0, y: 0, w, h }, w, h, t, dt, weather);
          drawImmersivePlacard(ctx, w, h, piece, slotInfo, quote);
        }
      } else {
        renderLoadingOrOffline(ctx, w, h, piece, slotInfo, weather, entry.failed, t);
      }
    }

    return {
      id: 'masterpiece',
      title: '名画呼吸',
      subtitle: '中西双馆 · 365 日高清真迹与实时天象',
      getHall: function () { return hallMode; },
      setHall: function (hMode) {
        if (hMode === 'cn' || hMode === 'west' || hMode === 'mix') {
          hallMode = hMode;
          dayOffset = 0;
          try { localStorage.setItem(STORAGE_HALL_KEY, hMode); } catch (e) {}
        }
      },
      getStyle: function () { return styleMode; },
      setStyle: function (m) {
        if (m === 'daily365' || m === 'weather365') {
          styleMode = m;
          try { localStorage.setItem(STORAGE_STYLE_KEY, m); } catch (e) {}
        }
      },
      getFit: function () { return fitMode; },
      setFit: function (f) {
        if (f === 'gallery' || f === 'immersive') {
          fitMode = f;
          try { localStorage.setItem(STORAGE_FIT_KEY, f); } catch (e) {}
        }
      },
      stepDay: function (delta) { dayOffset += delta; },
      randomDay: function () {
        const len = getActiveCatalog().length;
        dayOffset = Math.floor(Math.random() * len);
      },
      resetToday: function () { dayOffset = 0; },
      getDayOffset: function () { return dayOffset; },
      getCurrentSlotInfo: function (almanac, weather) { return pickPainting(almanac, weather); },
      getCounts: function () {
        return { cn: cnCatalog.length, west: westCatalog.length, mix: mixedCatalog.length };
      },
      onCatalogReady: function (fn) { readyListeners.push(fn); },
      render
    };
  }

  window.LF.createMasterpieceArt = createMasterpieceArt;
})();
