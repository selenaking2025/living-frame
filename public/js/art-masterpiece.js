(function () {
  window.LF = window.LF || {};

  const STORAGE_STYLE_KEY = 'lf_masterpiece_style_v2';
  const STORAGE_FIT_KEY = 'lf_masterpiece_fit_v1';

  const IIIF_BASE = 'https://www.artic.edu/iiif/2';

  // Instant built-in fallback catalog before masterpieces-365.json finishes loading
  const FALLBACK_WORKS = [
    { day: 1, id: 20684, img: 'f8fd76e9-c396-5678-36ed-6a348c904d27', t: 'Paris Street; Rainy Day', tc: '雨中的巴黎街道', a: 'Gustave Caillebotte', ac: '古斯塔夫·卡耶博特', y: '1877', d: '212.2 × 276.2 cm', w: 3000, h: 2300, m: ['rain', 'cloudy'] },
    { day: 2, id: 45838, img: 'd4e43d76-594b-ce65-c1a3-45c865624f70', t: 'Snow at Louveciennes', tc: '卢沃西安的雪', a: 'Camille Pissarro', ac: '卡米耶·毕沙罗', y: 'c. 1870', d: '46.2 × 55.6 cm', w: 3000, h: 2450, m: ['snow', 'cloudy'] },
    { day: 3, id: 56905, img: '50034c7f-ce51-00f1-430e-a6f7efc233fc', t: 'Nocturne: Blue and Gold—Southampton Water', tc: '蓝与金的夜曲', a: 'James McNeill Whistler', ac: '詹姆斯·惠斯勒', y: '1872', d: '50.5 × 76 cm', w: 3000, h: 2000, m: ['night', 'fog'] },
    { day: 4, id: 14620, img: 'b0effb1c-ff23-bbaa-f809-9fd94e31c1a0', t: 'Cliff Walk at Pourville', tc: '普尔维尔悬崖漫步', a: 'Claude Monet', ac: '克劳德·莫奈', y: '1882', d: '66.5 × 82.3 cm', w: 3000, h: 2400, m: ['clear'] },
    { day: 5, id: 64818, img: 'a38e2828-ec6f-ece1-a30f-70243449197b', t: 'Stacks of Wheat (End of Summer)', tc: '夏末干草堆', a: 'Claude Monet', ac: '克劳德·莫奈', y: '1890–91', d: '60 × 100.5 cm', w: 3000, h: 1800, m: ['dusk', 'clear'] },
    { day: 6, id: 16564, img: '838d8c33-a3b4-68ea-587b-87ceec2011af', t: 'Branch of the Seine near Giverny (Mist)', tc: '吉维尼塞纳河支流（晨雾）', a: 'Claude Monet', ac: '克劳德·莫奈', y: '1897', d: '89.9 × 92.7 cm', w: 3000, h: 2900, m: ['fog', 'cloudy'] },
    { day: 7, id: 16568, img: '3c27b499-af56-f0d5-93b5-a7f2f1ad5813', t: 'Water Lilies', tc: '睡莲', a: 'Claude Monet', ac: '克劳德·莫奈', y: '1906', d: '89.9 × 94.1 cm', w: 3000, h: 2850, m: ['cloudy', 'clear'] },
    { day: 8, id: 24645, img: 'b3974542-b9b4-7568-fc4b-966738f61d78', t: 'Under the Wave off Kanagawa', tc: '神奈川冲浪里', a: 'Katsushika Hokusai', ac: '葛饰北斋', y: '1830–33', d: '25.7 × 37.9 cm', w: 3000, h: 2050, m: ['storm', 'rain'] }
  ];

  function buildIiifUrl(imageId, widthTier) {
    return IIIF_BASE + '/' + imageId + '/full/' + widthTier + ',/0/default.jpg';
  }

  function createMasterpieceArt() {
    // Modes: 'daily365' (365日一画+实时光影) | 'weather365' (按实时天象从365馆藏选画)
    let styleMode = 'daily365';
    // Framing: 'gallery' (原画完整比例+1:1高分装裱) | 'immersive' (高分满屏沉浸)
    let fitMode = 'gallery';
    let dayOffset = 0;

    try {
      const savedStyle = localStorage.getItem(STORAGE_STYLE_KEY);
      if (savedStyle === 'daily365' || savedStyle === 'weather365') {
        styleMode = savedStyle;
      }
      const savedFit = localStorage.getItem(STORAGE_FIT_KEY);
      if (savedFit === 'gallery' || savedFit === 'immersive') {
        fitMode = savedFit;
      }
    } catch (e) {}

    let catalog = FALLBACK_WORKS;
    let catalogLoaded = false;

    fetch('./data/masterpieces-365.json')
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (data && Array.isArray(data.works) && data.works.length > 0) {
          catalog = data.works;
          catalogLoaded = true;
        }
      })
      .catch(function () {});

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

    // Load 1686px Retina high-res IIIF image first, falling back smoothly to 843px only if needed
    function ensureImage(piece) {
      let entry = imgCache[piece.id];
      if (entry) return entry;

      const img = new Image();
      img.referrerPolicy = 'no-referrer';
      entry = { img, loaded: false, failed: false, tier: 1686 };
      imgCache[piece.id] = entry;

      img.onload = function () {
        entry.loaded = true;
      };
      img.onerror = function () {
        if (entry.tier === 1686) {
          entry.tier = 843;
          img.src = buildIiifUrl(piece.img, 843);
        } else {
          entry.failed = true;
        }
      };
      img.src = buildIiifUrl(piece.img, 1686);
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
      const total = catalog.length;
      const dayIdx = ((almanac.dayOfYear - 1 + dayOffset) % total + total) % total;

      if (styleMode === 'weather365') {
        const mood = pickTargetMood(weather);
        const matches = catalog.filter(function (w) {
          return w.m && w.m.indexOf(mood) !== -1;
        });
        if (matches.length > 0) {
          const idx = ((almanac.dayOfYear - 1 + dayOffset) % matches.length + matches.length) % matches.length;
          return { piece: matches[idx], slotNumber: matches[idx].day || (idx + 1), totalCount: total, matchedMood: mood };
        }
      }

      const piece = catalog[dayIdx];
      return { piece, slotNumber: piece.day || (dayIdx + 1), totalCount: total, matchedMood: null };
    }

    // Real-time circadian museum lighting & subtle weather atmosphere layered cleanly over artwork
    function applyLivingAtmosphere(ctx, rect, fullW, fullH, t, dt, weather, audioEnergy) {
      const cond = weather.condition;
      const hour = weather.hour;
      const isNight = hour >= 19.2 || hour < 5.8;
      const isDusk = hour >= 16.5 && hour < 19.2;
      const isDawn = hour >= 5.8 && hour < 8.5;

      // 1. Circadian gallery light temperature over the painting canvas itself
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
        const pulse = 1 + Math.sin(t * 0.5) * 0.04 + audioEnergy * 0.12;
        const cx = rect.x + rect.w * 0.5;
        const cy = rect.y + rect.h * 0.44;
        const maxR = Math.max(rect.w, rect.h) * 0.85 * pulse;
        const spot = ctx.createRadialGradient(cx, cy, maxR * 0.18, cx, cy, maxR);
        spot.addColorStop(0, 'rgba(255, 232, 188, 0.06)');
        spot.addColorStop(0.6, 'rgba(14, 18, 28, 0.10)');
        spot.addColorStop(1, 'rgba(8, 12, 22, 0.42)');
        ctx.fillStyle = spot;
        ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
      }

      const sheenX = rect.x + rect.w * (0.28 + 0.18 * Math.sin(t * 0.18));
      const sheen = ctx.createLinearGradient(sheenX - rect.w * 0.3, rect.y, sheenX + rect.w * 0.3, rect.y + rect.h);
      sheen.addColorStop(0, 'rgba(255, 255, 255, 0)');
      sheen.addColorStop(0.5, 'rgba(255, 252, 244, ' + (isNight ? 0.035 : 0.055) + ')');
      sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = sheen;
      ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
      ctx.restore();

      // 2. Real-time atmospheric weather particles scaled smoothly to real precipitation mm/h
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

    function drawImmersivePlacard(ctx, w, h, titleLine, creditLine, quote, badgeText) {
      ctx.save();
      const grad = ctx.createLinearGradient(0, h * 0.66, 0, h);
      grad.addColorStop(0, 'rgba(12, 14, 18, 0)');
      grad.addColorStop(0.5, 'rgba(12, 14, 18, 0.56)');
      grad.addColorStop(1, 'rgba(12, 14, 18, 0.86)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, h * 0.66, w, h * 0.34);

      const minD = Math.min(w, h);
      const padX = Math.round(minD * 0.052);
      const padY = Math.round(minD * 0.042);
      const maxW = w - padX * 2;
      let yCursor = h - padY;

      const metaSize = Math.max(10, Math.round(minD * 0.017));
      ctx.font = '400 ' + metaSize + 'px -apple-system, "PingFang SC", sans-serif';
      ctx.fillStyle = 'rgba(222, 216, 206, 0.78)';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText(creditLine, padX, yCursor);
      yCursor -= metaSize * 1.55;

      const titleSize = Math.max(13, Math.round(minD * 0.0235));
      ctx.font = '500 ' + titleSize + 'px "Songti SC", "STSong", serif';
      ctx.fillStyle = 'rgba(250, 246, 238, 0.96)';
      const trimTitle = ctx.measureText(titleLine).width > maxW ? titleLine.slice(0, 34) + '…' : titleLine;
      ctx.fillText(trimTitle, padX, yCursor);
      yCursor -= titleSize * 1.6;

      const qSize = Math.max(12, Math.round(minD * 0.022));
      ctx.font = '400 ' + qSize + 'px "Songti SC", "STSong", Georgia, serif';
      ctx.fillStyle = 'rgba(246, 240, 228, 0.86)';
      const qStr = '“' + quote.text + '”';
      if (ctx.measureText(qStr).width <= maxW) {
        ctx.fillText(qStr, padX, yCursor);
      } else {
        const comma = qStr.indexOf('，');
        const cut = comma > 4 && comma < qStr.length - 4 ? comma + 1 : Math.floor(qStr.length / 2);
        ctx.fillText(qStr.slice(cut), padX, yCursor);
        ctx.fillText(qStr.slice(0, cut), padX, yCursor - qSize * 1.38);
      }

      if (badgeText) {
        ctx.font = '500 ' + Math.max(9, Math.round(minD * 0.0145)) + 'px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillStyle = 'rgba(246, 238, 222, 0.65)';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(badgeText, padX, Math.round(minD * 0.04));
      }
      ctx.restore();
    }

    function drawGalleryWall(ctx, w, h, weather) {
      const hour = weather.hour;
      const isNight = hour >= 19.2 || hour < 5.8;
      const isDusk = hour >= 16.5 && hour < 19.2;

      const wallTop = isNight ? '#15171C' : isDusk ? '#26211F' : '#EAE4D8';
      const wallBot = isNight ? '#0E1014' : isDusk ? '#1B1716' : '#DDD6C7';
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

    // Museum True-Aspect Wall Presentation (zero blur upscaling, zero cropped brushstrokes, authentic gallery plaque below!)
    function renderGalleryFraming(ctx, w, h, img, piece, slotInfo, weather, quote, t, dt, audioEnergy) {
      const { isNight, isDusk } = drawGalleryWall(ctx, w, h, weather);

      const minD = Math.min(w, h);
      const padX = Math.round(w * 0.068);
      const topZone = Math.round(h * 0.068);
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

      ctx.save();
      ctx.shadowColor = isNight ? 'rgba(0, 0, 0, 0.72)' : 'rgba(28, 22, 16, 0.30)';
      ctx.shadowBlur = Math.round(minD * 0.045);
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = Math.round(minD * 0.018);
      ctx.fillStyle = isNight ? '#1E1A16' : '#3A3128';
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

      applyLivingAtmosphere(ctx, { x: dx, y: dy, w: dw, h: dh }, w, h, t, dt, weather, audioEnergy);

      const inkMain = isNight || isDusk ? 'rgba(244, 238, 228, 0.94)' : '#23201C';
      const inkSub = isNight || isDusk ? 'rgba(192, 184, 172, 0.72)' : '#6B645A';
      const accent = isNight || isDusk ? '#D8A262' : '#A63E2E';

      const labelX = Math.max(padX, dx);
      const labelMaxW = Math.min(w - padX * 2, Math.max(dw, w * 0.76));
      const labelTop = dy + dh + Math.round(minD * 0.042);

      ctx.save();
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';

      const tagSize = Math.max(10, Math.round(minD * 0.0155));
      ctx.font = '500 ' + tagSize + 'px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = accent;
      const dayTag =
        'NO. ' + String(slotInfo.slotNumber).padStart(3, '0') + ' / ' + slotInfo.totalCount +
        (slotInfo.matchedMood ? ' · 气象联动' : ' · 每日馆藏') +
        (dayOffset !== 0 ? ' (漫游)' : '') +
        '  ·  ' + (piece.w >= 1686 ? '1686P HD' : 'HD');
      ctx.fillText(dayTag, labelX, labelTop);

      const titleSize = Math.max(14, Math.round(minD * 0.025));
      ctx.font = '500 ' + titleSize + 'px "Songti SC", "STSong", Georgia, serif';
      ctx.fillStyle = inkMain;
      const rawTitle = piece.tc ? '《' + piece.tc + '》' : piece.t;
      let displayTitle = rawTitle;
      while (displayTitle.length > 10 && ctx.measureText(displayTitle).width > labelMaxW) {
        displayTitle = displayTitle.slice(0, -2) + '…';
      }
      ctx.fillText(displayTitle, labelX, labelTop + tagSize * 1.55);

      const artistName = piece.ac ? piece.ac + ' (' + piece.a + ')' : piece.a;
      const metaParts = [artistName];
      if (piece.y) metaParts.push(piece.y);
      if (piece.d) metaParts.push(piece.d);
      const metaLine = metaParts.join(' · ');

      const metaSize = Math.max(11, Math.round(minD * 0.0175));
      ctx.font = '400 ' + metaSize + 'px -apple-system, "PingFang SC", sans-serif';
      ctx.fillStyle = inkSub;
      let trimMeta = metaLine;
      while (trimMeta.length > 14 && ctx.measureText(trimMeta).width > labelMaxW) {
        trimMeta = trimMeta.slice(0, -2) + '…';
      }
      ctx.fillText(trimMeta, labelX, labelTop + tagSize * 1.55 + titleSize * 1.38);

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
        while (qTrim.length > 14 && ctx.measureText(qTrim).width > labelMaxW) {
          qTrim = qTrim.slice(0, -2) + '…';
        }
        ctx.fillText(qTrim, labelX, qY + 4);
      }
      ctx.restore();
    }

    function renderLoadingOrOffline(ctx, w, h, piece, slotInfo, weather, failed, t) {
      const { isNight, isDusk } = drawGalleryWall(ctx, w, h, weather);
      const inkMain = isNight || isDusk ? 'rgba(244, 238, 228, 0.88)' : '#23201C';
      const inkSub = isNight || isDusk ? 'rgba(192, 184, 172, 0.65)' : '#6B645A';
      const minD = Math.min(w, h);

      // Quiet museum frame outline while 1686P scan streams in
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
      ctx.font = '500 ' + Math.max(14, Math.round(minD * 0.025)) + 'px "Songti SC", "STSong", serif';
      const pulse = failed ? 0.85 : 0.55 + 0.35 * Math.sin(t * 2.4);
      ctx.globalAlpha = pulse;
      ctx.fillText(
        failed ? '当前处于离线状态，联网后自动呈现高清真迹' : '正在从馆藏调取 1686P 真迹…',
        w * 0.5,
        fy + fh * 0.44
      );

      ctx.globalAlpha = 0.8;
      ctx.fillStyle = inkSub;
      ctx.font = '400 ' + Math.max(11, Math.round(minD * 0.018)) + 'px -apple-system, "PingFang SC", sans-serif';
      const nameStr = (piece.tc ? '《' + piece.tc + '》' : piece.t) + ' · ' + (piece.ac || piece.a);
      ctx.fillText(nameStr.slice(0, 42), w * 0.5, fy + fh * 0.58);
      ctx.fillText(
        'NO. ' + String(slotInfo.slotNumber).padStart(3, '0') + ' / ' + slotInfo.totalCount + ' · 芝加哥艺术学院 CC0',
        w * 0.5,
        fy + fh * 0.70
      );
      ctx.restore();
    }

    let lastT = 0;

    function render(ctx, w, h, t, env) {
      const dt = lastT ? Math.min(0.05, t - lastT) : 0.016;
      lastT = t;

      const weather = env.weather;
      const almanac = env.almanac;
      const audioEnergy = env.audioFrame ? env.audioFrame.energy : 0;
      const quote = window.LF.quotes
        ? window.LF.quotes.getQuote({
            workId: 'masterpiece',
            condition: weather.condition,
            hour: weather.hour,
            dateKey: almanac.dateKey + '-' + dayOffset,
            almanacVerse: almanac.verse
          })
        : { text: almanac.verse.line, source: almanac.verse.author };

      const slotInfo = pickPainting(almanac, weather);
      const piece = slotInfo.piece;
      const entry = ensureImage(piece);

      if (entry.loaded && entry.img.naturalWidth > 0) {
        if (fitMode === 'gallery') {
          renderGalleryFraming(ctx, w, h, entry.img, piece, slotInfo, weather, quote, t, dt, audioEnergy);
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

          applyLivingAtmosphere(ctx, { x: 0, y: 0, w, h }, w, h, t, dt, weather, audioEnergy);

          const titleStr = (piece.tc ? '《' + piece.tc + '》' : piece.t) + ' · ' + (piece.ac || piece.a);
          const creditStr = (piece.y ? piece.y + ' · ' : '') + (piece.d ? piece.d + ' · ' : '') + '芝加哥艺术学院 CC0';
          const badge = 'NO. ' + String(slotInfo.slotNumber).padStart(3, '0') + ' / ' + slotInfo.totalCount + ' · ' + entry.tier + 'P HD';
          drawImmersivePlacard(ctx, w, h, titleStr, creditStr, quote, badge);
        }
      } else {
        renderLoadingOrOffline(ctx, w, h, piece, slotInfo, weather, entry.failed, t);
      }
    }

    return {
      id: 'masterpiece',
      title: '名画呼吸',
      subtitle: '365 日高清馆藏 · 实时光线与天象融汇',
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
      stepDay: function (delta) {
        dayOffset += delta;
      },
      randomDay: function () {
        dayOffset = Math.floor(Math.random() * 365);
      },
      resetToday: function () {
        dayOffset = 0;
      },
      getDayOffset: function () { return dayOffset; },
      getCurrentSlotInfo: function (almanac, weather) {
        return pickPainting(almanac, weather);
      },
      getCatalogCount: function () { return catalog.length; },
      isCatalogLoaded: function () { return catalogLoaded; },
      render
    };
  }

  window.LF.createMasterpieceArt = createMasterpieceArt;
})();
