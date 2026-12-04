(function () {
  window.LF = window.LF || {};

  const STORAGE_STYLE_KEY = 'lf_masterpiece_style_v1';

  // Verified CC0 Public Domain artworks from the Art Institute of Chicago (IIIF CDN, CORS-enabled)
  const AIC_CATALOG = {
    rain: {
      id: 'caillebotte_rain',
      titleCn: '雨中的巴黎街道',
      titleEn: 'Paris Street; Rainy Day',
      artist: '古斯塔夫·卡耶博特',
      year: '1877',
      museum: '芝加哥艺术学院 · CC0 公版馆藏',
      url: 'https://www.artic.edu/iiif/2/f8fd76e9-c396-5678-36ed-6a348c904d27/full/843,/0/default.jpg'
    },
    snow: {
      id: 'pissarro_snow',
      titleCn: '卢沃西安的雪',
      titleEn: 'Snow at Louveciennes',
      artist: '卡米耶·毕沙罗',
      year: '约 1870',
      museum: '芝加哥艺术学院 · CC0 公版馆藏',
      url: 'https://www.artic.edu/iiif/2/d4e43d76-594b-ce65-c1a3-45c865624f70/full/843,/0/default.jpg'
    },
    storm: {
      id: 'hokusai_wave',
      titleCn: '神奈川冲浪里',
      titleEn: 'Under the Wave off Kanagawa',
      artist: '葛饰北斋',
      year: '1830–33',
      museum: '芝加哥艺术学院 · CC0 公版馆藏',
      url: 'https://www.artic.edu/iiif/2/b3974542-b9b4-7568-fc4b-966738f61d78/full/843,/0/default.jpg'
    },
    fog: {
      id: 'monet_mist',
      titleCn: '吉维尼塞纳河支流（晨雾）',
      titleEn: 'Branch of the Seine near Giverny (Mist)',
      artist: '克劳德·莫奈',
      year: '1897',
      museum: '芝加哥艺术学院 · CC0 公版馆藏',
      url: 'https://www.artic.edu/iiif/2/838d8c33-a3b4-68ea-587b-87ceec2011af/full/843,/0/default.jpg'
    },
    dusk: {
      id: 'monet_wheat',
      titleCn: '夏末干草堆',
      titleEn: 'Stacks of Wheat (End of Summer)',
      artist: '克劳德·莫奈',
      year: '1890–91',
      museum: '芝加哥艺术学院 · CC0 公版馆藏',
      url: 'https://www.artic.edu/iiif/2/a38e2828-ec6f-ece1-a30f-70243449197b/full/843,/0/default.jpg'
    },
    night: {
      id: 'whistler_nocturne',
      titleCn: '蓝与金的夜曲',
      titleEn: 'Nocturne: Blue and Gold—Southampton Water',
      artist: '詹姆斯·惠斯勒',
      year: '1872',
      museum: '芝加哥艺术学院 · CC0 公版馆藏',
      url: 'https://www.artic.edu/iiif/2/50034c7f-ce51-00f1-430e-a6f7efc233fc/full/843,/0/default.jpg'
    },
    cloudy: {
      id: 'monet_lilies',
      titleCn: '睡莲',
      titleEn: 'Water Lilies',
      artist: '克劳德·莫奈',
      year: '1906',
      museum: '芝加哥艺术学院 · CC0 公版馆藏',
      url: 'https://www.artic.edu/iiif/2/3c27b499-af56-f0d5-93b5-a7f2f1ad5813/full/843,/0/default.jpg'
    },
    clear: {
      id: 'monet_cliff',
      titleCn: '普尔维尔悬崖漫步',
      titleEn: 'Cliff Walk at Pourville',
      artist: '克劳德·莫奈',
      year: '1882',
      museum: '芝加哥艺术学院 · CC0 公版馆藏',
      url: 'https://www.artic.edu/iiif/2/b0effb1c-ff23-bbaa-f809-9fd94e31c1a0/full/843,/0/default.jpg'
    }
  };

  function pickMuseumPiece(weather) {
    const cond = weather.condition;
    const h = weather.hour;
    if (cond === 'snow') return AIC_CATALOG.snow;
    if (cond === 'storm') return AIC_CATALOG.storm;
    if (cond === 'rain' || cond === 'heavy_rain') return AIC_CATALOG.rain;
    if (cond === 'fog' || (h >= 5 && h < 8)) return AIC_CATALOG.fog;
    if (h >= 19.5 || h < 5) return AIC_CATALOG.night;
    if (h >= 16.5 && h < 19.5) return AIC_CATALOG.dusk;
    if (cond === 'cloudy' || cond === 'partly_cloudy') return AIC_CATALOG.cloudy;
    return AIC_CATALOG.clear;
  }

  function createMasterpieceArt() {
    let styleMode = 'museum'; // 'museum' | 'vangogh' | 'rothko'
    try {
      const saved = localStorage.getItem(STORAGE_STYLE_KEY);
      if (saved === 'museum' || saved === 'vangogh' || saved === 'rothko') styleMode = saved;
    } catch (e) {}

    const imgCache = {};
    const rand = window.LF.almanac.mulberry32(1889);

    // Pre-generate rain, snow, dust particles for museum living overlay
    const rainDrops = [];
    for (let i = 0; i < 95; i++) {
      rainDrops.push({ x: rand(), y: rand(), len: 0.03 + rand() * 0.04, speed: 0.65 + rand() * 0.55 });
    }
    const snowFlakes = [];
    for (let i = 0; i < 85; i++) {
      snowFlakes.push({ x: rand(), y: rand(), r: 1.2 + rand() * 2.2, speed: 0.045 + rand() * 0.06, phase: rand() * 6.28 });
    }
    const glints = [];
    for (let i = 0; i < 32; i++) {
      glints.push({ x: 0.08 + rand() * 0.84, y: 0.1 + rand() * 0.72, r: 1 + rand() * 1.8, phase: rand() * 6.28 });
    }

    // Dynamic Van Gogh Starry Flow impasto strokes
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

    // Subtle canvas linen texture tile for Rothko / oil feel
    let linenTile = null;
    function getLinenTile() {
      if (linenTile) return linenTile;
      const c = document.createElement('canvas');
      c.width = 96;
      c.height = 96;
      const g = c.getContext('2d');
      const r = window.LF.almanac.mulberry32(5512);
      for (let y = 0; y < 96; y += 3) {
        g.fillStyle = 'rgba(255,250,240,0.028)';
        g.fillRect(0, y, 96, 1);
      }
      for (let x = 0; x < 96; x += 3) {
        g.fillStyle = 'rgba(0,0,0,0.032)';
        g.fillRect(x, 0, 1, 96);
      }
      for (let i = 0; i < 240; i++) {
        g.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.035)';
        g.fillRect(r() * 96, r() * 96, 1.5, 1.5);
      }
      linenTile = c;
      return c;
    }

    function ensureImage(piece) {
      let entry = imgCache[piece.id];
      if (entry) return entry;
      const img = new Image();
      img.referrerPolicy = 'no-referrer';
      entry = { img, loaded: false, failed: false };
      imgCache[piece.id] = entry;
      img.onload = function () { entry.loaded = true; };
      img.onerror = function () { entry.failed = true; };
      img.src = piece.url;
      return entry;
    }

    function flowAngle(nx, ny, t) {
      // Swirling vortex field echoing Van Gogh's turbulent skies
      const v1x = 0.48, v1y = 0.30;
      const v2x = 0.74, v2y = 0.24;
      const dx1 = nx - v1x, dy1 = ny - v1y;
      const d1 = Math.sqrt(dx1 * dx1 + dy1 * dy1) + 0.05;
      const dx2 = nx - v2x, dy2 = ny - v2y;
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

    let lastT = 0;

    function renderVanGogh(ctx, w, h, t, dt, env) {
      // Deep ultramarine night sky backdrop
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#0B1733');
      bg.addColorStop(0.55, '#142B59');
      bg.addColorStop(0.82, '#1D3C6B');
      bg.addColorStop(1, '#0D1422');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Luminous concentric star halos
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

        // Dashed impasto halo ring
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

      // Flowing impasto brush strokes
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

      // Rolling nocturnal hills & glowing Saint-Rémy village silhouettes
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

      // Church steeple & warm village windows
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

      // Dramatic flame-like foreground cypress tree on left
      ctx.save();
      ctx.fillStyle = '#091118';
      ctx.beginPath();
      ctx.moveTo(w * 0.07, h);
      ctx.quadraticCurveTo(w * 0.06, h * 0.62, w * 0.13, h * 0.34);
      ctx.quadraticCurveTo(w * 0.155, h * 0.19, w * 0.18, h * 0.15);
      ctx.quadraticCurveTo(w * 0.20, h * 0.30, w * 0.21, h * 0.52);
      ctx.quadraticCurveTo(w * 0.24, h * 0.76, w * 0.22, h);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    function renderRothko(ctx, w, h, t, env) {
      const temp = env.weather.tempC;
      const cond = env.weather.condition;
      const hour = env.weather.hour;
      const energy = env.audioFrame ? env.audioFrame.energy : 0.12;

      // Curated Rothko pigment mood matched to temperature, weather & hour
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
        // Multi-pass feathered oil wash edges (Rothko signature glow)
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

      // Subtle canvas weave
      const pat = ctx.createPattern(getLinenTile(), 'repeat');
      if (pat) {
        ctx.fillStyle = pat;
        ctx.fillRect(0, 0, w, h);
      }

      return pal.label;
    }

    function drawPlacardOverlay(ctx, w, h, titleLine, creditLine, quote) {
      ctx.save();
      const grad = ctx.createLinearGradient(0, h * 0.68, 0, h);
      grad.addColorStop(0, 'rgba(12, 14, 18, 0)');
      grad.addColorStop(0.55, 'rgba(12, 14, 18, 0.52)');
      grad.addColorStop(1, 'rgba(12, 14, 18, 0.82)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, h * 0.68, w, h * 0.32);

      const minD = Math.min(w, h);
      const padX = Math.round(minD * 0.052);
      const padY = Math.round(minD * 0.044);
      const maxW = w - padX * 2;

      // Quote line right above artwork credit
      const qSize = Math.max(13, Math.round(minD * 0.025));
      ctx.font = '400 ' + qSize + 'px "Songti SC", "STSong", Georgia, serif';
      ctx.fillStyle = 'rgba(248, 244, 236, 0.92)';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';

      const quoteText = '“' + quote.text + '”';
      let yCursor = h - padY;

      // Museum artwork credit at bottom
      const metaSize = Math.max(10, Math.round(minD * 0.0175));
      ctx.font = '400 ' + metaSize + 'px -apple-system, "PingFang SC", sans-serif';
      ctx.fillStyle = 'rgba(222, 216, 206, 0.76)';
      ctx.fillText(creditLine, padX, yCursor);
      yCursor -= metaSize * 1.55;

      // Artwork title
      const titleSize = Math.max(13, Math.round(minD * 0.023));
      ctx.font = '500 ' + titleSize + 'px "Songti SC", "STSong", serif';
      ctx.fillStyle = 'rgba(250, 246, 238, 0.94)';
      ctx.fillText(titleLine, padX, yCursor);
      yCursor -= titleSize * 1.65;

      // Quote text (wrap up to 2 lines cleanly)
      ctx.font = '400 ' + qSize + 'px "Songti SC", "STSong", Georgia, serif';
      ctx.fillStyle = 'rgba(246, 240, 228, 0.86)';
      if (ctx.measureText(quoteText).width <= maxW) {
        ctx.fillText(quoteText, padX, yCursor);
      } else {
        const mid = Math.floor(quoteText.length / 2);
        let cut = quoteText.indexOf('，', Math.max(4, mid - 6));
        if (cut < 0 || cut > quoteText.length - 4) cut = mid;
        else cut += 1;
        ctx.fillText(quoteText.slice(cut), padX, yCursor);
        ctx.fillText(quoteText.slice(0, cut), padX, yCursor - qSize * 1.38);
      }
      ctx.restore();
    }

    function render(ctx, w, h, t, env) {
      const dt = lastT ? Math.min(0.05, t - lastT) : 0.016;
      lastT = t;

      const weather = env.weather;
      const almanac = env.almanac;
      const cond = weather.condition;
      const quote = window.LF.quotes
        ? window.LF.quotes.getQuote({
            workId: 'masterpiece',
            condition: cond,
            hour: weather.hour,
            dateKey: almanac.dateKey,
            almanacVerse: almanac.verse
          })
        : { text: almanac.verse.line, source: almanac.verse.author };

      if (styleMode === 'vangogh') {
        renderVanGogh(ctx, w, h, t, dt, env);
        drawPlacardOverlay(
          ctx, w, h,
          '《星夜流场》· 致敬文森特·梵高',
          '实时油画流场笔触 · ' + quote.source,
          quote
        );
        return;
      }

      if (styleMode === 'rothko') {
        const rothkoTitle = renderRothko(ctx, w, h, t, env);
        drawPlacardOverlay(
          ctx, w, h,
          '《' + rothkoTitle + '》· 致敬马克·罗斯科',
          '随温度与光线呼吸 · ' + quote.source,
          quote
        );
        return;
      }

      // Default: Real CC0 Museum Masterpiece + Living Weather Overlay
      const piece = pickMuseumPiece(weather);
      const entry = ensureImage(piece);

      if (entry.loaded && entry.img.naturalWidth > 0) {
        // Cover-crop with gentle Ken Burns museum breathing
        const zoom = 1.025 + 0.02 * Math.sin(t * 0.14);
        const panX = Math.sin(t * 0.09) * 8;
        const panY = Math.cos(t * 0.07) * 6;
        const iw = entry.img.naturalWidth;
        const ih = entry.img.naturalHeight;
        const scale = Math.max(w / iw, h / ih) * zoom;
        const dw = iw * scale;
        const dh = ih * scale;
        const dx = (w - dw) * 0.5 + panX;
        const dy = (h - dh) * 0.5 + panY;

        ctx.drawImage(entry.img, dx, dy, dw, dh);

        // Subtle atmospheric weather living overlay matching real weather
        if (cond === 'rain' || cond === 'heavy_rain' || cond === 'storm') {
          ctx.save();
          ctx.strokeStyle = 'rgba(220, 232, 245, 0.34)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          for (let i = 0; i < rainDrops.length; i++) {
            const d = rainDrops[i];
            d.y += d.speed * dt * 1.4;
            d.x -= d.speed * dt * 0.22;
            if (d.y > 1) { d.y = -0.04; d.x = Math.random() * 1.15; }
            if (d.x < -0.1) d.x += 1.2;
            ctx.moveTo(d.x * w, d.y * h);
            ctx.lineTo(d.x * w - d.len * h * 0.18, d.y * h + d.len * h);
          }
          ctx.stroke();
          ctx.restore();
        } else if (cond === 'snow') {
          ctx.save();
          for (let i = 0; i < snowFlakes.length; i++) {
            const sf = snowFlakes[i];
            sf.y += sf.speed * dt;
            sf.x += Math.sin(t * 0.8 + sf.phase) * 0.015 * dt;
            if (sf.y > 1.02) { sf.y = -0.02; sf.x = Math.random(); }
            ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
            ctx.beginPath();
            ctx.arc(sf.x * w, sf.y * h, sf.r, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        } else if (cond === 'fog') {
          ctx.save();
          const drift = ((t * 0.012) % 1) * w;
          const mg = ctx.createRadialGradient(drift, h * 0.45, 20, drift, h * 0.45, w * 0.75);
          mg.addColorStop(0, 'rgba(242, 244, 246, 0.22)');
          mg.addColorStop(1, 'rgba(242, 244, 246, 0)');
          ctx.fillStyle = mg;
          ctx.fillRect(0, 0, w, h);
          ctx.restore();
        } else {
          // Delicate twinkling dust / starlight / water glints
          ctx.save();
          for (let i = 0; i < glints.length; i++) {
            const g = glints[i];
            const a = 0.06 + 0.28 * Math.max(0, Math.sin(t * 1.3 + g.phase));
            ctx.fillStyle = 'rgba(255, 248, 224, ' + a + ')';
            ctx.beginPath();
            ctx.arc(g.x * w, g.y * h, g.r, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        drawPlacardOverlay(
          ctx, w, h,
          '《' + piece.titleCn + '》· ' + piece.artist + ' (' + piece.year + ')',
          piece.museum + ' · ' + quote.source,
          quote
        );
      } else {
        // Seamless offline / loading fallback: Dynamic Van Gogh Starry Flow!
        renderVanGogh(ctx, w, h, t, dt, env);
        drawPlacardOverlay(
          ctx, w, h,
          entry.failed ? '《星夜流场》· 离线名画模式' : '正在从博物馆调取《' + piece.titleCn + '》…',
          '致敬文森特·梵高 · ' + quote.source,
          quote
        );
      }
    }

    return {
      id: 'masterpiece',
      title: '名画呼吸',
      subtitle: '世界名画 · 馆藏真迹与动态油画',
      getStyle: function () { return styleMode; },
      setStyle: function (m) {
        if (m === 'museum' || m === 'vangogh' || m === 'rothko') {
          styleMode = m;
          try { localStorage.setItem(STORAGE_STYLE_KEY, m); } catch (e) {}
        }
      },
      render
    };
  }

  window.LF.createMasterpieceArt = createMasterpieceArt;
})();
