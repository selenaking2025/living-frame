(function () {
  window.LF = window.LF || {};

  const STORAGE_HALL_KEY = 'lf_masterpiece_hall_v1';
  const STORAGE_STYLE_KEY = 'lf_masterpiece_style_v2';
  const STORAGE_FIT_KEY = 'lf_masterpiece_fit_v1';

  const FALLBACK_CN = [
    { day: 1, id: 136950, cat: 'cn', src: 'https://openaccess-cdn.clevelandart.org/1961.421/1961.421_print.jpg', web: 'https://openaccess-cdn.clevelandart.org/1961.421/1961.421_web.jpg', t: 'Scholar Reclining and Watching Rising Clouds', tc: '坐看云起图', a: 'Ma Lin', ac: '马麟', dy: '南宋', y: '1256', med: '绢本水墨团扇', d: '25.1 × 25.3 cm', w: 3400, h: 2821, m: ['cloudy', 'fog', 'clear'], p: '行到水穷处，坐看云起时。', pa: '唐·王维', mus: '克利夫兰艺术博物馆' }
  ];
  const FALLBACK_WEST = [];

  function buildCandidateUrls(piece) {
    const group = piece.cat === 'cn' ? 'cn' : 'west';
    const urls = ['./artworks/' + group + '/' + piece.id + '.jpg'];
    if (piece.src) urls.push(piece.src);
    if (piece.web && piece.web !== piece.src) urls.push(piece.web);
    return urls;
  }

  // 146 Chinese + 219 Western interleaved (2:3) into one 365-day year
  function buildMixed365(cnList, westList) {
    if (!cnList.length) return westList;
    if (!westList.length) return cnList;
    const out = [];
    let ci = 0;
    let wi = 0;
    for (let i = 0; i < 365; i++) {
      const wantCn = (i % 5 === 0 || i % 5 === 2) && ci < cnList.length;
      if (wantCn) out.push(Object.assign({}, cnList[ci++], { mixDay: i + 1 }));
      else if (wi < westList.length) out.push(Object.assign({}, westList[wi++], { mixDay: i + 1 }));
      else if (ci < cnList.length) out.push(Object.assign({}, cnList[ci++], { mixDay: i + 1 }));
    }
    return out;
  }

  function createMasterpieceArt() {
    let hallMode = 'mix';
    let styleMode = 'daily365';
    let fitMode = 'gallery';
    let dayOffset = 0;

    try {
      const h = localStorage.getItem(STORAGE_HALL_KEY);
      if (h === 'cn' || h === 'west' || h === 'mix') hallMode = h;
      const s = localStorage.getItem(STORAGE_STYLE_KEY);
      if (s === 'daily365' || s === 'weather365') styleMode = s;
      const f = localStorage.getItem(STORAGE_FIT_KEY);
      if (f === 'gallery' || f === 'immersive') fitMode = f;
    } catch (e) {}

    let cnCatalog = FALLBACK_CN;
    let westCatalog = FALLBACK_WEST;
    let mixedCatalog = buildMixed365(cnCatalog, westCatalog);
    const readyListeners = [];

    function rebuild() {
      mixedCatalog = buildMixed365(cnCatalog, westCatalog);
      readyListeners.forEach(function (fn) { try { fn(); } catch (e) {} });
    }

    function loadCatalog(url, cat, assign) {
      fetch(url)
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (data) {
          if (data && Array.isArray(data.works) && data.works.length) {
            assign(data.works.map(function (w) { return Object.assign({ cat: cat }, w); }));
            rebuild();
          }
        })
        .catch(function () {});
    }
    loadCatalog('./data/masterpieces-cn.json', 'cn', function (l) { cnCatalog = l; });
    loadCatalog('./data/masterpieces-365.json', 'west', function (l) { westCatalog = l; });

    function activeCatalog() {
      if (hallMode === 'cn') return cnCatalog;
      if (hallMode === 'west' && westCatalog.length) return westCatalog;
      return mixedCatalog;
    }

    function targetMood(weather) {
      const c = weather.condition;
      const h = weather.hour;
      if (c === 'snow') return 'snow';
      if (c === 'storm') return 'storm';
      if (c === 'rain' || c === 'heavy_rain') return 'rain';
      if (c === 'fog' || (h >= 5 && h < 8)) return 'fog';
      if (h >= 19.5 || h < 5) return 'night';
      if (h >= 16.5) return 'dusk';
      if (c === 'cloudy' || c === 'partly_cloudy') return 'cloudy';
      return 'clear';
    }

    function pickPainting(almanac, weather) {
      const list = activeCatalog();
      const total = list.length;
      const base = almanac.dayOfYear - 1 + dayOffset;

      if (styleMode === 'weather365') {
        const mood = targetMood(weather);
        const matches = list.filter(function (w) { return w.m && w.m.indexOf(mood) !== -1; });
        if (matches.length) {
          const picked = matches[((base % matches.length) + matches.length) % matches.length];
          return {
            piece: picked,
            slotNumber: hallMode === 'mix' ? picked.mixDay : picked.day,
            totalCount: total,
            matchedMood: mood,
            hall: hallMode
          };
        }
      }
      const idx = ((base % total) + total) % total;
      const piece = list[idx];
      return {
        piece: piece,
        slotNumber: (hallMode === 'mix' ? piece.mixDay : piece.day) || idx + 1,
        totalCount: total,
        matchedMood: null,
        hall: hallMode
      };
    }

    function resolveQuote(piece, almanac, weather) {
      const ch = window.LF.quotes ? window.LF.quotes.getChannel() : 'auto';
      if (ch === 'auto' && piece.cat === 'cn' && piece.p) {
        return { text: piece.p, source: piece.pa || '' };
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

    // ---------- image loading: same-origin mirror first, museum CDN as fallback ----------
    const imgCache = {};
    function ensureImage(piece) {
      const key = piece.cat + '-' + piece.id;
      let entry = imgCache[key];
      if (entry) return entry;
      const img = new Image();
      img.referrerPolicy = 'no-referrer';
      entry = { img: img, loaded: false, failed: false, idx: 0, urls: buildCandidateUrls(piece), shownAt: 0 };
      imgCache[key] = entry;
      img.onload = function () { entry.loaded = true; };
      img.onerror = function () {
        entry.idx += 1;
        if (entry.idx < entry.urls.length) img.src = entry.urls[entry.idx];
        else entry.failed = true;
      };
      img.src = entry.urls[0];
      return entry;
    }

    // ---------- living atmosphere particles ----------
    const rand = window.LF.almanac.mulberry32(1889);
    const rain = [];
    for (let i = 0; i < 110; i++) rain.push({ x: rand(), y: rand(), len: 0.025 + rand() * 0.04, sp: 0.6 + rand() * 0.6 });
    const snow = [];
    for (let i = 0; i < 90; i++) snow.push({ x: rand(), y: rand(), r: 0.8 + rand() * 1.8, sp: 0.035 + rand() * 0.05, ph: rand() * 6.28 });
    const motes = [];
    for (let i = 0; i < 26; i++) motes.push({ x: rand(), y: rand(), r: 0.7 + rand() * 1.2, ph: rand() * 6.28 });

    function drawAtmosphere(ctx, r, t, dt, weather) {
      const c = weather.condition;
      const hr = weather.hour;
      const night = hr >= 19.2 || hr < 5.8;
      const dusk = hr >= 16.5 && hr < 19.2;
      const dawn = hr >= 5.8 && hr < 8.5;
      const pInt = weather.precipIntensity > 0 ? weather.precipIntensity : 0.55;

      ctx.save();
      ctx.beginPath();
      ctx.rect(r.x, r.y, r.w, r.h);
      ctx.clip();

      // Light temperature of the hour, laid over the print like real window light
      if (dusk) {
        const g = ctx.createLinearGradient(r.x + r.w, r.y, r.x, r.y + r.h);
        g.addColorStop(0, 'rgba(255, 186, 110, 0.20)');
        g.addColorStop(0.6, 'rgba(255, 160, 90, 0.05)');
        g.addColorStop(1, 'rgba(60, 30, 50, 0.10)');
        ctx.fillStyle = g;
        ctx.fillRect(r.x, r.y, r.w, r.h);
      } else if (dawn) {
        const g = ctx.createLinearGradient(r.x, r.y, r.x + r.w, r.y + r.h);
        g.addColorStop(0, 'rgba(255, 226, 205, 0.14)');
        g.addColorStop(1, 'rgba(140, 170, 210, 0.08)');
        ctx.fillStyle = g;
        ctx.fillRect(r.x, r.y, r.w, r.h);
      } else if (night) {
        const cx = r.x + r.w * 0.5;
        const cy = r.y + r.h * 0.42;
        const R = Math.max(r.w, r.h) * 0.8;
        const g = ctx.createRadialGradient(cx, cy, R * 0.2, cx, cy, R);
        g.addColorStop(0, 'rgba(255, 236, 200, 0.04)');
        g.addColorStop(1, 'rgba(6, 8, 14, 0.30)');
        ctx.fillStyle = g;
        ctx.fillRect(r.x, r.y, r.w, r.h);
      }

      if (c === 'rain' || c === 'heavy_rain' || c === 'storm') {
        const n = Math.max(18, Math.round(rain.length * pInt));
        ctx.strokeStyle = 'rgba(232, 240, 250, ' + (0.16 + pInt * 0.22) + ')';
        ctx.lineWidth = 0.7 + pInt * 0.4;
        ctx.beginPath();
        for (let i = 0; i < n; i++) {
          const d = rain[i];
          d.y += d.sp * dt * (1 + pInt * 0.6);
          d.x -= d.sp * dt * 0.12;
          if (d.y > 1.05) { d.y = -0.05; d.x = Math.random() * 1.1; }
          if (d.x < -0.05) d.x += 1.1;
          const x = r.x + d.x * r.w;
          const y = r.y + d.y * r.h;
          ctx.moveTo(x, y);
          ctx.lineTo(x - d.len * r.h * 0.12, y + d.len * r.h);
        }
        ctx.stroke();
      } else if (c === 'snow') {
        const n = Math.max(20, Math.round(snow.length * Math.max(0.4, pInt)));
        ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
        for (let i = 0; i < n; i++) {
          const s = snow[i];
          s.y += s.sp * dt;
          s.x += Math.sin(t * 0.7 + s.ph) * 0.01 * dt;
          if (s.y > 1.03) { s.y = -0.03; s.x = Math.random(); }
          ctx.beginPath();
          ctx.arc(r.x + s.x * r.w, r.y + s.y * r.h, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (c === 'fog') {
        const drift = r.x + ((t * 0.012) % 1.4 - 0.2) * r.w;
        const g = ctx.createRadialGradient(drift, r.y + r.h * 0.55, 10, drift, r.y + r.h * 0.55, r.w * 0.7);
        g.addColorStop(0, 'rgba(240, 242, 244, 0.26)');
        g.addColorStop(1, 'rgba(240, 242, 244, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(r.x, r.y, r.w, r.h);
      } else if (!night) {
        for (let i = 0; i < motes.length; i++) {
          const m = motes[i];
          const a = 0.05 + 0.16 * Math.max(0, Math.sin(t * 0.9 + m.ph));
          ctx.fillStyle = 'rgba(255, 249, 228, ' + a + ')';
          ctx.beginPath();
          ctx.arc(r.x + (m.x + Math.sin(t * 0.2 + m.ph) * 0.02) * r.w, r.y + (m.y + Math.cos(t * 0.17 + m.ph) * 0.02) * r.h, m.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    let lastT = 0;
    let lastKey = '';
    let state = 'loading';
    let plateCache = null;

    // The print (shadow + image + keyline) is static, so compose it once per piece/size/tone
    // and only redraw the live atmosphere on top each frame. Keeps an A8 iPad cool.
    function composePlate(entry, w, h, dark, pad, dpr) {
      const iw = entry.img.naturalWidth;
      const ih = entry.img.naturalHeight;
      const c = document.createElement('canvas');
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
      const g = c.getContext('2d');
      g.scale(dpr, dpr);
      g.imageSmoothingEnabled = true;
      g.imageSmoothingQuality = 'high';
      let r;
      if (fitMode === 'immersive') {
        const bw = Math.max(10, w - pad * 2);
        const bh = Math.max(10, h - pad * 2);
        const s = Math.max(bw / iw, bh / ih);
        g.save();
        g.beginPath();
        g.rect(pad, pad, bw, bh);
        g.clip();
        g.drawImage(entry.img, pad + (bw - iw * s) / 2, pad + (bh - ih * s) / 2, iw * s, ih * s);
        g.restore();
        r = { x: pad, y: pad, w: bw, h: bh };
      } else {
        const s = Math.min((w - pad * 2) / iw, (h - pad * 2) / ih);
        const dw = Math.round(iw * s);
        const dh = Math.round(ih * s);
        r = { x: Math.round((w - dw) / 2), y: Math.round((h - dh) / 2), w: dw, h: dh };
        g.shadowColor = dark ? 'rgba(0, 0, 0, 0.56)' : 'rgba(54, 40, 24, 0.19)';
        g.shadowBlur = 24;
        g.shadowOffsetY = 10;
        g.fillStyle = dark ? '#0c0d0f' : '#d8cfc0';
        g.fillRect(r.x, r.y, r.w, r.h);
        g.shadowColor = 'transparent';
        g.drawImage(entry.img, r.x, r.y, r.w, r.h);
        // Fine gallery frame: crisp warm-umber outer molding + subtle inner keyline
        g.strokeStyle = dark ? 'rgba(224, 210, 186, 0.24)' : 'rgba(56, 46, 36, 0.72)';
        g.lineWidth = 2;
        g.strokeRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
        g.strokeStyle = dark ? 'rgba(0, 0, 0, 0.55)' : 'rgba(246, 239, 224, 0.42)';
        g.lineWidth = 1;
        g.strokeRect(r.x + 2.5, r.y + 2.5, r.w - 5, r.h - 5);
      }
      return { canvas: c, rect: r };
    }

    function render(ctx, w, h, t, env) {
      const dt = lastT ? Math.min(0.08, t - lastT) : 0.016;
      lastT = t;

      const info = pickPainting(env.almanac, env.weather);
      const piece = info.piece;
      const entry = ensureImage(piece);
      const dark = env.tone === 'dark';
      const pad = env.pad || 0;
      const dpr = env.dpr || 1;
      const key = piece.cat + '-' + piece.id;

      ctx.clearRect(0, 0, w, h);

      let rect = null;
      if (entry.loaded && entry.img.naturalWidth) {
        state = 'loaded';
        if (lastKey !== key) { entry.shownAt = t; lastKey = key; }
        const cacheKey = key + '|' + w + 'x' + h + '|' + dark + '|' + fitMode + '|' + pad + '|' + dpr;
        if (!plateCache || plateCache.key !== cacheKey) {
          plateCache = composePlate(entry, w, h, dark, pad, dpr);
          plateCache.key = cacheKey;
        }
        rect = plateCache.rect;
        const fade = Math.min(1, (t - entry.shownAt) / 0.8);
        ctx.save();
        ctx.globalAlpha = fade * fade * (3 - 2 * fade);
        ctx.drawImage(plateCache.canvas, 0, 0, w, h);
        ctx.restore();
        drawAtmosphere(ctx, plateCache.rect, t, dt, env.weather);
      } else {
        state = entry.failed ? 'failed' : 'loading';
        const ratio = piece.w && piece.h ? piece.w / piece.h : 0.75;
        let pw = w - pad * 2;
        let ph = pw / ratio;
        if (ph > h - pad * 2) { ph = h - pad * 2; pw = ph * ratio; }
        const x = (w - pw) / 2;
        const y = (h - ph) / 2;
        rect = { x: x, y: y, w: pw, h: ph };
        const a = entry.failed ? 0.6 : 0.4 + 0.3 * Math.sin(t * 2.2);
        ctx.fillStyle = dark ? 'rgba(255, 255, 255, ' + (0.035 * a) + ')' : 'rgba(60, 45, 30, ' + (0.06 * a) + ')';
        ctx.fillRect(x, y, pw, ph);
        ctx.strokeStyle = dark ? 'rgba(255, 255, 255, ' + (0.16 * a) + ')' : 'rgba(60, 45, 30, ' + (0.2 * a) + ')';
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, y + 0.5, pw - 1, ph - 1);
      }
      return Object.assign({ rect: rect }, info);
    }

    return {
      getHall: function () { return hallMode; },
      setHall: function (m) {
        if (m === 'cn' || m === 'west' || m === 'mix') {
          hallMode = m;
          dayOffset = 0;
          try { localStorage.setItem(STORAGE_HALL_KEY, m); } catch (e) {}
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
      stepDay: function (d) { dayOffset += d; },
      randomDay: function () { dayOffset = 1 + Math.floor(Math.random() * (activeCatalog().length - 1)); },
      resetToday: function () { dayOffset = 0; },
      getDayOffset: function () { return dayOffset; },
      getSlotInfo: pickPainting,
      resolveQuote: resolveQuote,
      getState: function () { return state; },
      getCounts: function () { return { cn: cnCatalog.length, west: westCatalog.length, mix: mixedCatalog.length }; },
      onCatalogReady: function (fn) { readyListeners.push(fn); },
      render: render
    };
  }

  window.LF.createMasterpieceArt = createMasterpieceArt;
})();
