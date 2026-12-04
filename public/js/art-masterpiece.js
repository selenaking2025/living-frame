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
    // Styles: 'daily365' (365天一画+实时光影) | 'weather365' (按实时天象从365馆藏选画) | 'vangogh' | 'rothko'
    let styleMode = 'daily365';
    // Framing: 'gallery' (原画完整比例+1:1高分装裱) | 'immersive' (高分满屏沉浸)
    let fitMode = 'gallery';
    let dayOffset = 0; // allows browsing yesterday / tomorrow / random across all 365 works

    try {
      const savedStyle = localStorage.getItem(STORAGE_STYLE_KEY);
      if (savedStyle === 'daily365' || savedStyle === 'weather365' || savedStyle === 'vangogh' || savedStyle === 'rothko') {
        styleMode = savedStyle;
      }
      const savedFit = localStorage.getItem(STORAGE_FIT_KEY);
      if (savedFit === 'gallery' || savedFit === 'immersive') {
        fitMode = savedFit;
      }
    } catch (e) {}

    let catalog = FALLBACK_WORKS;
    let catalogLoaded = false;

    // Fetch full 365-day verified CC0 high-resolution archive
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

    // Dynamic Van Gogh Starry Flow strokes
    const strokes = [];
    const vgColors = ['#183463', '#234C8A', '#3268AB', '#4E86C2', '#8CB6DB', '#E8C563', '#F5DF98', '#102242'];
    for (let i = 0; i < 380; i++) {
      const y = rand() * 0.80;
      const isWarm = rand() < (y < 0.55 ? 0.24 : 0.1);
      strokes.push({
        x: rand(),
        y: y,
        len: 0.018 + rand() * 0.026,
        thick: 2.0 + rand() * 3.2,
        speed: 0.008 + rand() * 0.016,
        color: isWarm ? vgColors[5 + (i % 2)] : vgColors[i % 5],
        alpha: 0.55 + rand() * 0.38
      });
    }

    const vgStars = [
      { x: 0.24, y: 0.22, r: 0.055 },
      { x: 0.48, y: 0.30, r: 0.068 },
      { x: 0.78, y: 0.19, r: 0.082 },
      { x: 0.63, y: 0.42, r: 0.044 },
      { x: 0.34, y: 0.47, r: 0.040 }
    ];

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

    function flowAngle(nx, ny, t) {
      const dx1 = nx - 0.48, dy1 = ny - 0.30;
      const d1 = Math.sqrt(dx1 * dx1 + dy1 * dy1) + 0.05;
      const dx2 = nx - 0.74, dy2 = ny - 0.24;
      const d2 = Math.sqrt(dx2 * dx2 + dy2 * dy2) + 0.06;
      const swirl1 = Math.atan2(dy1, dx1) + Math.PI * 0.52;
      const swirl2 = Math.atan2(dy2, dx2) - Math.PI * 0.48;
      const w1 = Math.exp(-d1 * 4.2);
      const w2 = Math.exp(-d2 * 4.6);
      const base = Math.sin(ny * 7.5 + t * 0.25) * 0.55 + Math.cos(nx * 5.2 - t * 0.18) * 0.35;
      const vx = Math.cos(base) * (1 - w1 * 0.7 - w2 * 0.5) + Math.cos(swirl1) * w1 * 1.4 + Math.cos(swirl2) * w2 * 1.1;
      const vy = Math.sin(base) * (1 - w1 * 0.7 - w2 * 0.5) + Math.sin(swirl1) * w1 * 1.4 + Math.sin(swirl2) * w2 * 1.1;
      return Math.atan2(vy, vx);
    }

    function renderVanGogh(ctx, w, h, t, dt, env) {
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#0B1733');
      bg.addColorStop(0.55, '#142B59');
      bg.addColorStop(0.82, '#1D3C6B');
      bg.addColorStop(1, '#0D1422');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      const minD = Math.min(w, h);
      for (let i = 0; i < vgStars.length; i++) {
        const s = vgStars[i];
        const sx = s.x * w;
        const sy = s.y * h;
        const sr = s.r * minD * (1 + 0.07 * Math.sin(t * 1.4 + i));
        const g = ctx.createRadialGradient(sx, sy, sr * 0.08, sx, sy, sr * 1.6);
        g.addColorStop(0, 'rgba(255, 240, 176, 0.92)');
        g.addColorStop(0.32, 'rgba(238, 198, 92, 0.45)');
        g.addColorStop(0.7, 'rgba(94, 152, 212, 0.16)');
        g.addColorStop(1, 'rgba(20, 43, 89, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(sx, sy, sr * 1.6, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.strokeStyle = 'rgba(246, 224, 145, 0.65)';
        ctx.lineWidth = 2.6;
        ctx.setLineDash([7, 5]);
        ctx.lineDashOffset = -t * 10 * (i % 2 === 0 ? 1 : -1);
        ctx.beginPath();
        ctx.arc(sx, sy, sr * 0.72, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.lineCap = 'round';
      const windBoost = Math.max(0.7, Math.min(2.2, (env.weather.windKmh || 10) / 10));
      for (let i = 0; i < strokes.length; i++) {
        const st = strokes[i];
        const ang = flowAngle(st.x, st.y, t);
        st.x += Math.cos(ang) * st.speed * dt * windBoost;
        st.y += Math.sin(ang) * st.speed * dt * windBoost;
        if (st.x < -0.04) st.x += 1.08;
        if (st.x > 1.04) st.x -= 1.08;
        if (st.y < -0.03) st.y = 0.76;
        if (st.y > 0.80) st.y = 0.02;

        const x0 = st.x * w;
        const y0 = st.y * h;
        const dx = Math.cos(ang) * st.len * minD;
        const dy = Math.sin(ang) * st.len * minD;
        ctx.strokeStyle = st.color;
        ctx.globalAlpha = st.alpha;
        ctx.lineWidth = st.thick;
        ctx.beginPath();
        ctx.moveTo(x0 - dx * 0.5, y0 - dy * 0.5);
        ctx.lineTo(x0 + dx * 0.5, y0 + dy * 0.5);
        ctx.stroke();
      }
      ctx.restore();

      const hillY = h * 0.76;
      ctx.fillStyle = '#111F38';
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let i = 0; i <= 40; i++) {
        const nx = i / 40;
        const hy = hillY - Math.sin(nx * 5.2 + 0.5) * h * 0.045 - Math.cos(nx * 11) * h * 0.015;
        ctx.lineTo(nx * w, hy);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      const spireX = w * 0.56;
      ctx.fillStyle = '#0C1424';
      ctx.beginPath();
      ctx.moveTo(spireX - 8, h * 0.85);
      ctx.lineTo(spireX, h * 0.65);
      ctx.lineTo(spireX + 8, h * 0.85);
      ctx.closePath();
      ctx.fill();

      const cottages = [0.34, 0.42, 0.49, 0.62, 0.70, 0.79];
      for (let i = 0; i < cottages.length; i++) {
        const cx = cottages[i] * w;
        const cy = h * (0.81 + (i % 2) * 0.025);
        ctx.fillStyle = '#0C1524';
        ctx.fillRect(cx - 14, cy, 28, 22);
        ctx.fillStyle = '#F6CE6E';
        ctx.globalAlpha = 0.75 + 0.25 * Math.sin(t * 1.9 + i * 2.1);
        ctx.fillRect(cx - 7, cy + 6, 5, 6);
        ctx.fillRect(cx + 3, cy + 6, 5, 6);
        ctx.globalAlpha = 1;
      }

      ctx.fillStyle = '#091118';
      ctx.beginPath();
      ctx.moveTo(w * 0.07, h);
      ctx.quadraticCurveTo(w * 0.06, h * 0.62, w * 0.13, h * 0.34);
      ctx.quadraticCurveTo(w * 0.155, h * 0.19, w * 0.18, h * 0.15);
      ctx.quadraticCurveTo(w * 0.20, h * 0.30, w * 0.21, h * 0.52);
      ctx.quadraticCurveTo(w * 0.24, h * 0.76, w * 0.22, h);
      ctx.closePath();
      ctx.fill();
    }

    function renderRothko(ctx, w, h, t, env) {
      const temp = env.weather.tempC;
      const cond = env.weather.condition;
      const hour = env.weather.hour;
      const energy = env.audioFrame ? env.audioFrame.energy : 0.12;

      let pal;
      if (hour >= 20 || hour < 5.5) {
        pal = { ground: '#15141A', top: '#242942', mid: '#482834', bot: '#1E1A22', label: '深蓝与酒红 · 夜色色域' };
      } else if (cond === 'rain' || cond === 'heavy_rain' || cond === 'storm') {
        pal = { ground: '#1E2429', top: '#2E4352', mid: '#5D6E73', bot: '#242B30', label: '群青与铅灰 · 雨日色域' };
      } else if (cond === 'snow' || temp <= 4) {
        pal = { ground: '#D9DDD8', top: '#8E9AA6', mid: '#CBD2D6', bot: '#566470', label: '银霜与石板 · 寒冬色域' };
      } else if (hour >= 16.5 && hour < 20) {
        pal = { ground: '#2B1915', top: '#C4532D', mid: '#DF8E3C', bot: '#4F211B', label: '镉橙与赭红 · 暮光色域' };
      } else {
        pal = { ground: '#C8A677', top: '#C25132', mid: '#E3B45A', bot: '#3E5159', label: '朱砂与藤黄 · 晴昼色域' };
      }

      ctx.fillStyle = pal.ground;
      ctx.fillRect(0, 0, w, h);

      const breathe = Math.sin(t * 0.35) * 6 + energy * 14;
      const drawSoftBlock = function (bx, by, bw, bh, color, alpha) {
        ctx.save();
        for (let pass = 4; pass >= 0; pass--) {
          const inset = pass * 6;
          ctx.fillStyle = color;
          ctx.globalAlpha = pass === 0 ? alpha * 0.88 : alpha * (0.14 + (4 - pass) * 0.05);
          ctx.fillRect(bx - inset, by - inset, bw + inset * 2, bh + inset * 2);
        }
        ctx.restore();
      };

      const mx = w * 0.085;
      const bw = w * 0.83;
      drawSoftBlock(mx, h * 0.075, bw, h * 0.31 + breathe * 0.4, pal.top, 0.92);
      drawSoftBlock(mx, h * 0.425 + breathe * 0.2, bw, h * 0.24, pal.mid, 0.88);
      drawSoftBlock(mx, h * 0.70 - breathe * 0.2, bw, h * 0.22, pal.bot, 0.92);

      const pat = ctx.createPattern(getLinenTile(), 'repeat');
      if (pat) {
        ctx.fillStyle = pat;
        ctx.fillRect(0, 0, w, h);
      }
      return pal.label;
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
        // Warm golden-hour diagonal sunlight across the canvas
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
        // Intimate after-hours museum track spotlight (warm center, softly shaded edges)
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

      // Subtle oil-glaze museum skylight sheen sweeping imperceptibly
      const sheenX = rect.x + rect.w * (0.28 + 0.18 * Math.sin(t * 0.18));
      const sheen = ctx.createLinearGradient(sheenX - rect.w * 0.3, rect.y, sheenX + rect.w * 0.3, rect.y + rect.h);
      sheen.addColorStop(0, 'rgba(255, 255, 255, 0)');
      sheen.addColorStop(0.5, 'rgba(255, 252, 244, ' + (isNight ? 0.035 : 0.055) + ')');
      sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = sheen;
      ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
      ctx.restore();

      // 2. Real-time atmospheric weather particles across the full gallery view
      if (cond === 'rain' || cond === 'heavy_rain' || cond === 'storm') {
        ctx.save();
        ctx.strokeStyle = isNight ? 'rgba(210, 226, 245, 0.26)' : 'rgba(232, 240, 248, 0.30)';
        ctx.lineWidth = 0.95;
        ctx.beginPath();
        for (let i = 0; i < rainDrops.length; i++) {
          const d = rainDrops[i];
          d.y += d.speed * dt * 1.35;
          d.x -= d.speed * dt * 0.2;
          if (d.y > 1) { d.y = -0.04; d.x = Math.random() * 1.15; }
          if (d.x < -0.1) d.x += 1.2;
          ctx.moveTo(d.x * fullW, d.y * fullH);
          ctx.lineTo(d.x * fullW - d.len * fullH * 0.16, d.y * fullH + d.len * fullH);
        }
        ctx.stroke();
        ctx.restore();
      } else if (cond === 'snow') {
        ctx.save();
        for (let i = 0; i < snowFlakes.length; i++) {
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
        // Gentle gallery sunlit dust motes floating lazily in the air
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

    // Museum True-Aspect Wall Presentation (zero blur upscaling, zero cropped brushstrokes, authentic gallery plaque below!)
    function renderGalleryFraming(ctx, w, h, img, piece, slotInfo, weather, quote, t, dt, audioEnergy) {
      const hour = weather.hour;
      const isNight = hour >= 19.2 || hour < 5.8;
      const isDusk = hour >= 16.5 && hour < 19.2;

      // 1. Museum Gallery Wall Surface (adapts smoothly from warm limestone by day to intimate charcoal at night)
      const wallTop = isNight ? '#15171C' : isDusk ? '#26211F' : '#EAE4D8';
      const wallBot = isNight ? '#0E1014' : isDusk ? '#1B1716' : '#DDD6C7';
      const wallGrad = ctx.createLinearGradient(0, 0, 0, h);
      wallGrad.addColorStop(0, wallTop);
      wallGrad.addColorStop(1, wallBot);
      ctx.fillStyle = wallGrad;
      ctx.fillRect(0, 0, w, h);

      // Subtle wall linen texture
      const pat = ctx.createPattern(getLinenTile(), 'repeat');
      if (pat) {
        ctx.fillStyle = pat;
        ctx.fillRect(0, 0, w, h);
      }

      // Soft overhead museum track light cone on the wall
      const cone = ctx.createRadialGradient(w * 0.5, h * 0.04, 10, w * 0.5, h * 0.36, Math.max(w, h) * 0.72);
      cone.addColorStop(0, isNight ? 'rgba(255, 236, 198, 0.14)' : 'rgba(255, 253, 246, 0.42)');
      cone.addColorStop(0.55, isNight ? 'rgba(255, 230, 185, 0.03)' : 'rgba(255, 250, 240, 0.08)');
      cone.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = cone;
      ctx.fillRect(0, 0, w, h);

      // 2. Compute exact true-aspect uncropped painting rectangle inside gallery stage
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

      // 3. Real physical museum drop shadow & recessed dark-walnut/gilded micro-molding
      ctx.save();
      ctx.shadowColor = isNight ? 'rgba(0, 0, 0, 0.72)' : 'rgba(28, 22, 16, 0.30)';
      ctx.shadowBlur = Math.round(minD * 0.045);
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = Math.round(minD * 0.018);
      ctx.fillStyle = isNight ? '#1E1A16' : '#3A3128';
      ctx.fillRect(dx - 5, dy - 5, dw + 10, dh + 10);
      ctx.restore();

      // Subtle antique brass inner slip
      ctx.strokeStyle = isNight ? 'rgba(198, 166, 108, 0.42)' : 'rgba(176, 146, 92, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(dx - 1.5, dy - 1.5, dw + 3, dh + 3);

      // 4. Draw painting at highest possible Retina sharpness!
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, dx, dy, dw, dh);
      ctx.restore();

      // 5. Apply Real-Time Living Circadian Light & Weather Atmosphere
      applyLivingAtmosphere(ctx, { x: dx, y: dy, w: dw, h: dh }, w, h, t, dt, weather, audioEnergy);

      // 6. Archival Museum Wall Label cleanly below the painting (zero overlap with canvas!)
      const inkMain = isNight || isDusk ? 'rgba(244, 238, 228, 0.94)' : '#23201C';
      const inkSub = isNight || isDusk ? 'rgba(192, 184, 172, 0.72)' : '#6B645A';
      const accent = isNight || isDusk ? '#D8A262' : '#A63E2E';

      const labelX = Math.max(padX, dx);
      const labelMaxW = Math.min(w - padX * 2, Math.max(dw, w * 0.76));
      const labelTop = dy + dh + Math.round(minD * 0.042);

      ctx.save();
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';

      // Row 1: 365-Day Exhibition Badge + Live Weather Light Tag
      const tagSize = Math.max(10, Math.round(minD * 0.0155));
      ctx.font = '500 ' + tagSize + 'px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = accent;
      const dayTag =
        'NO. ' + String(slotInfo.slotNumber).padStart(3, '0') + ' / ' + slotInfo.totalCount +
        (slotInfo.matchedMood ? ' · 气象联动' : ' · 每日馆藏') +
        (dayOffset !== 0 ? ' (漫游)' : '') +
        '  ·  ' + (piece.w >= 1686 ? '1686P HD' : 'HD');
      ctx.fillText(dayTag, labelX, labelTop);

      // Row 2: Painting Title (Chinese + original English if both available)
      const titleSize = Math.max(14, Math.round(minD * 0.025));
      ctx.font = '500 ' + titleSize + 'px "Songti SC", "STSong", Georgia, serif';
      ctx.fillStyle = inkMain;
      const rawTitle = piece.tc ? '《' + piece.tc + '》' : piece.t;
      let displayTitle = rawTitle;
      while (displayTitle.length > 10 && ctx.measureText(displayTitle).width > labelMaxW) {
        displayTitle = displayTitle.slice(0, -2) + '…';
      }
      ctx.fillText(displayTitle, labelX, labelTop + tagSize * 1.55);

      // Row 3: Artist, Year, Real Physical Dimensions & Museum Provenance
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

      // Row 4: Curated Art / Literature Quote gently separated by hairline with generous breathing room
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

      if (styleMode === 'vangogh') {
        renderVanGogh(ctx, w, h, t, dt, env);
        drawImmersivePlacard(ctx, w, h, '《星夜流场》· 致敬文森特·梵高', '实时油画流场笔触 · ' + quote.source, quote, 'GENERATIVE OIL FLOW');
        return;
      }

      if (styleMode === 'rothko') {
        const rothkoTitle = renderRothko(ctx, w, h, t, env);
        drawImmersivePlacard(ctx, w, h, '《' + rothkoTitle + '》· 致敬马克·罗斯科', '随温度与光线呼吸 · ' + quote.source, quote, 'GENERATIVE COLOR FIELD');
        return;
      }

      // 365-Day Verified CC0 Museum Collection (Daily Unique OR Weather-Matched)
      const slotInfo = pickPainting(almanac, weather);
      const piece = slotInfo.piece;
      const entry = ensureImage(piece);

      if (entry.loaded && entry.img.naturalWidth > 0) {
        if (fitMode === 'gallery') {
          renderGalleryFraming(ctx, w, h, entry.img, piece, slotInfo, weather, quote, t, dt, audioEnergy);
        } else {
          // High-Res 1686px Full-Bleed Immersive Mode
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
        // Seamless offline / loading fallback
        renderVanGogh(ctx, w, h, t, dt, env);
        const loadingTitle = entry.failed
          ? '《星夜流场》· 离线名画模式'
          : '正在调取高分真迹：' + (piece.tc ? '《' + piece.tc + '》' : piece.t) + '…';
        drawImmersivePlacard(
          ctx, w, h,
          loadingTitle,
          'NO. ' + String(slotInfo.slotNumber).padStart(3, '0') + ' / ' + slotInfo.totalCount + ' · 芝加哥艺术学院 CC0',
          quote,
          'LOADING 1686P MASTERPIECE'
        );
      }
    }

    return {
      id: 'masterpiece',
      title: '名画呼吸',
      subtitle: '365 日高清馆藏 · 实时光线与天象融汇',
      getStyle: function () { return styleMode; },
      setStyle: function (m) {
        if (m === 'daily365' || m === 'weather365' || m === 'vangogh' || m === 'rothko') {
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
      getCatalogCount: function () { return catalog.length; },
      isCatalogLoaded: function () { return catalogLoaded; },
      render
    };
  }

  window.LF.createMasterpieceArt = createMasterpieceArt;
})();
