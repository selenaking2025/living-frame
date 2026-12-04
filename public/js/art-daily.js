(function () {
  window.LF = window.LF || {};

  // Curated archival exhibition print palettes
  const PRINT_PALETTES = [
    { name: '松烟朱砂', paper: '#F4EFE4', ink: '#1D1E20', sub: '#6A655D', primary: '#B93E2C', secondary: '#2E3B46', tint: '#E7DEC9' },
    { name: '群青月白', paper: '#EEF0F2', ink: '#16202C', sub: '#5A6776', primary: '#22496E', secondary: '#C48A47', tint: '#DCE2E8' },
    { name: '赭石藤黄', paper: '#F5EFE2', ink: '#261E18', sub: '#766658', primary: '#A85832', secondary: '#C79B44', tint: '#E8DAC2' },
    { name: '黛绿素纸', paper: '#EFF1EA', ink: '#1B2521', sub: '#5F6D66', primary: '#2D594B', secondary: '#B64935', tint: '#DCE2D6' },
    { name: '夜墨银霜', paper: '#16181D', ink: '#EEEAE0', sub: '#97958E', primary: '#C95B42', secondary: '#D7B270', tint: '#232730' },
    { name: '暮紫暖金', paper: '#F3EEEA', ink: '#241E26', sub: '#6E6472', primary: '#553D67', secondary: '#CA8B4E', tint: '#E3DAE4' }
  ];

  function createDailyArt() {
    const randBase = window.LF.almanac.mulberry32(2026);
    const ambientMotes = [];
    for (let i = 0; i < 48; i++) {
      ambientMotes.push({
        x: randBase(),
        y: randBase(),
        r: 1 + randBase() * 1.8,
        speed: 0.02 + randBase() * 0.06,
        phase: randBase() * Math.PI * 2
      });
    }

    let lastT = 0;

    function drawMoonGlyph(ctx, cx, cy, r, phase, fg, bg) {
      ctx.save();
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();

      if (Math.abs(phase - 0.5) > 0.06) {
        const offset = Math.cos(phase * Math.PI * 2) * r * 1.45;
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(cx + offset, cy, r * 0.96, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = fg;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    function drawArchetype(ctx, arch, box, pal, rand, t, moonPhase) {
      const { x, y, w, h } = box;
      const cx = x + w * 0.5;
      const cy = y + h * 0.5;
      const minD = Math.min(w, h);
      const breathe = Math.sin(t * 0.45);

      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.clip();

      if (arch === 0) {
        // Archetype 0: Orbital Eclipse (日月合璧)
        ctx.fillStyle = pal.tint;
        ctx.fillRect(x, y, w, h);

        // Fine meridian crosshairs
        ctx.strokeStyle = pal.ink;
        ctx.globalAlpha = 0.16;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx, y + h * 0.08);
        ctx.lineTo(cx, y + h * 0.92);
        ctx.moveTo(x + w * 0.08, cy);
        ctx.lineTo(x + w * 0.92, cy);
        ctx.stroke();

        // Large mineral pigment disc
        ctx.globalAlpha = 0.92;
        ctx.fillStyle = pal.secondary;
        ctx.beginPath();
        ctx.arc(cx - minD * 0.07, cy + minD * 0.03, minD * 0.30, 0, Math.PI * 2);
        ctx.fill();

        // Primary overlapping vermilion/mineral orb
        ctx.fillStyle = pal.primary;
        ctx.globalAlpha = 0.9;
        ctx.beginPath();
        ctx.arc(cx + minD * 0.11, cy - minD * 0.06, minD * 0.21 + breathe * 2, 0, Math.PI * 2);
        ctx.fill();

        // Orbital hairline ring + slowly orbiting satellite dot
        const orbitR = minD * 0.39;
        ctx.strokeStyle = pal.ink;
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(cx, cy, orbitR, 0, Math.PI * 2);
        ctx.stroke();

        const ang = t * 0.12 + rand() * Math.PI * 2;
        ctx.fillStyle = pal.ink;
        ctx.globalAlpha = 0.9;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(ang) * orbitR, cy + Math.sin(ang) * orbitR, 4.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (arch === 1) {
        // Archetype 1: Arch & Horizon (山门观天)
        ctx.fillStyle = pal.tint;
        ctx.fillRect(x, y, w, h);

        const archW = w * 0.62;
        const archH = h * 0.78;
        const ax = cx - archW / 2;
        const ay = y + h * 0.12;
        const r = archW / 2;

        // Portal arch gradient
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(ax, ay + archH);
        ctx.lineTo(ax, ay + r);
        ctx.arc(cx, ay + r, r, Math.PI, 0, false);
        ctx.lineTo(ax + archW, ay + archH);
        ctx.closePath();
        ctx.clip();

        const pGrad = ctx.createLinearGradient(0, ay, 0, ay + archH);
        pGrad.addColorStop(0, pal.secondary);
        pGrad.addColorStop(1, pal.paper);
        ctx.fillStyle = pGrad;
        ctx.fillRect(ax, ay, archW, archH);

        // Floating sun/moon inside portal
        ctx.fillStyle = pal.primary;
        ctx.beginPath();
        ctx.arc(cx, ay + r * 0.95 + breathe * 4, r * 0.44, 0, Math.PI * 2);
        ctx.fill();

        // Calm stepped horizon bands
        ctx.fillStyle = pal.ink;
        ctx.globalAlpha = 0.78;
        ctx.fillRect(ax, ay + archH * 0.68, archW, archH * 0.34);
        ctx.fillStyle = pal.paper;
        ctx.globalAlpha = 0.22;
        for (let k = 0; k < 5; k++) {
          const ly = ay + archH * (0.72 + k * 0.055);
          ctx.fillRect(ax + 12, ly, archW - 24, 1.5);
        }
        ctx.restore();

        // Crisp hairline frame around portal
        ctx.strokeStyle = pal.ink;
        ctx.globalAlpha = 0.35;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(ax, ay + archH);
        ctx.lineTo(ax, ay + r);
        ctx.arc(cx, ay + r, r, Math.PI, 0, false);
        ctx.lineTo(ax + archW, ay + archH);
        ctx.stroke();
      } else if (arch === 2) {
        // Archetype 2: Concentric Zen Ripples (涟漪纪年)
        ctx.fillStyle = pal.tint;
        ctx.fillRect(x, y, w, h);

        const fx = cx + (rand() - 0.5) * w * 0.16;
        const fy = cy + (rand() - 0.5) * h * 0.14;
        ctx.strokeStyle = pal.secondary;
        ctx.lineWidth = 1.25;
        for (let i = 1; i <= 11; i++) {
          const rad = i * (minD * 0.052) + Math.sin(t * 0.5 - i * 0.35) * 2.5;
          ctx.globalAlpha = Math.max(0.08, 0.55 - i * 0.042);
          ctx.beginPath();
          ctx.arc(fx, fy, rad, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Bold focal sun disc
        ctx.globalAlpha = 0.94;
        ctx.fillStyle = pal.primary;
        ctx.beginPath();
        ctx.arc(fx, fy, minD * 0.12, 0, Math.PI * 2);
        ctx.fill();

        // Architectural diagonal hairline
        ctx.strokeStyle = pal.ink;
        ctx.globalAlpha = 0.35;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x + w * 0.12, y + h * 0.88);
        ctx.lineTo(x + w * 0.88, y + h * 0.12);
        ctx.stroke();
      } else {
        // Archetype 3: Stacked Monoliths (节气碑帖)
        ctx.fillStyle = pal.tint;
        ctx.fillRect(x, y, w, h);

        // Balanced proportional monoliths
        ctx.fillStyle = pal.secondary;
        ctx.globalAlpha = 0.9;
        ctx.fillRect(x + w * 0.14, y + h * 0.20, w * 0.34, h * 0.64);

        ctx.fillStyle = pal.ink;
        ctx.globalAlpha = 0.85;
        ctx.fillRect(x + w * 0.42, y + h * 0.44, w * 0.42, h * 0.40);

        // Suspended vermilion sphere
        ctx.fillStyle = pal.primary;
        ctx.globalAlpha = 0.95;
        ctx.beginPath();
        ctx.arc(x + w * 0.65, y + h * 0.27 + breathe * 3, minD * 0.145, 0, Math.PI * 2);
        ctx.fill();

        // Fine vertical rhythm lines
        ctx.strokeStyle = pal.paper;
        ctx.globalAlpha = 0.35;
        ctx.lineWidth = 1;
        for (let i = 1; i <= 4; i++) {
          const lx = x + w * (0.42 + i * 0.084);
          ctx.beginPath();
          ctx.moveTo(lx, y + h * 0.44);
          ctx.lineTo(lx, y + h * 0.84);
          ctx.stroke();
        }
      }

      // Live moon phase badge tucked cleanly inside corner of artwork panel
      drawMoonGlyph(ctx, x + w - 26, y + 26, 10, moonPhase, pal.ink, pal.tint);

      ctx.restore();
    }

    function wrapVerseLines(ctx, text, maxWidth) {
      if (ctx.measureText(text).width <= maxWidth) return [text];
      // Prefer splitting cleanly after Chinese comma or period
      const commaIdx = text.indexOf('，');
      if (commaIdx > 0 && commaIdx < text.length - 1) {
        const first = text.slice(0, commaIdx + 1);
        const rest = text.slice(commaIdx + 1);
        if (ctx.measureText(first).width <= maxWidth && ctx.measureText(rest).width <= maxWidth) {
          return [first, rest];
        }
      }
      const lines = [];
      let cur = '';
      for (let i = 0; i < text.length; i++) {
        const next = cur + text[i];
        if (cur && ctx.measureText(next).width > maxWidth) {
          lines.push(cur);
          cur = text[i];
        } else {
          cur = next;
        }
      }
      if (cur) lines.push(cur);
      return lines.slice(0, 3);
    }

    function drawCarvedSeal(ctx, sx, sy, sealS, char, bgColor, fgColor) {
      ctx.save();
      ctx.fillStyle = bgColor;
      ctx.fillRect(sx, sy, sealS, sealS);
      ctx.strokeStyle = fgColor;
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 1;
      ctx.strokeRect(sx + 2, sy + 2, sealS - 4, sealS - 4);
      ctx.globalAlpha = 1;
      ctx.fillStyle = fgColor;
      ctx.font = '600 ' + Math.round(sealS * 0.56) + 'px "Songti SC", "STSong", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(char, sx + sealS / 2, sy + sealS / 2 + 0.5);
      ctx.restore();
    }

    function render(ctx, w, h, t, env) {
      const dt = lastT ? Math.min(0.05, t - lastT) : 0.016;
      lastT = t;

      const almanac = env.almanac;
      const weather = env.weather;
      const seed = window.LF.almanac.hashString(almanac.dateKey);
      const rand = window.LF.almanac.mulberry32(seed);
      const isNight = weather.hour >= 20 || weather.hour < 5.5;

      // Pick deterministic daily palette (or dark ink print late at night for eye comfort)
      const pal = isNight ? PRINT_PALETTES[4] : PRINT_PALETTES[seed % PRINT_PALETTES.length];
      const archetype = almanac.dayOfYear % 4;
      const isLandscape = w > h;
      const minD = Math.min(w, h);

      // 1. Archival Poster Background
      ctx.fillStyle = pal.paper;
      ctx.fillRect(0, 0, w, h);

      // Hairline exhibition border inset
      const pad = Math.round(minD * 0.055);
      ctx.strokeStyle = pal.ink;
      ctx.globalAlpha = 0.16;
      ctx.lineWidth = 1;
      ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);
      ctx.globalAlpha = 1;

      if (!isLandscape) {
        // === PORTRAIT EXHIBITION POSTER LAYOUT (iPad mini 4 vertical signature!) ===
        const innerX = pad + Math.round(minD * 0.045);
        const innerW = w - innerX * 2;

        // Top Header Band: Big Sculpted Day Number + Month/Year + Solar Term
        const topY = pad + Math.round(h * 0.042);
        const dayStr = String(almanac.day).padStart(2, '0');
        const bigSize = Math.round(minD * 0.135);

        ctx.fillStyle = pal.ink;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.font = '300 ' + bigSize + 'px "Didot", "Bodoni 72", "Times New Roman", Georgia, serif';
        ctx.fillText(dayStr, innerX, topY - bigSize * 0.12);

        // Right side of header: Solar Term + Lunar Date + Weather
        ctx.textAlign = 'right';
        const termSize = Math.round(minD * 0.044);
        ctx.font = '500 ' + termSize + 'px "Songti SC", "STSong", "Noto Serif SC", serif';
        ctx.fillStyle = pal.primary;
        ctx.fillText(almanac.solarTerm.name, innerX + innerW, topY + 2);

        const metaSize = Math.max(11, Math.round(minD * 0.02));
        ctx.font = '400 ' + metaSize + 'px -apple-system, "PingFang SC", sans-serif';
        ctx.fillStyle = pal.sub;
        const lunarLine = (almanac.lunar ? almanac.lunar + ' · ' : '') + almanac.weekday;
        ctx.fillText(lunarLine, innerX + innerW, topY + termSize * 1.25);

        ctx.fillText(
          almanac.monthEn + ' ' + almanac.year + '  ·  ' + weather.cityName + ' ' + weather.conditionCn + ' ' + weather.tempC + '°',
          innerX + innerW,
          topY + termSize * 1.25 + metaSize * 1.5
        );

        // Centerpiece Generative Print Box
        const artY = topY + bigSize * 1.02;
        const artH = h * 0.54;
        drawArchetype(ctx, archetype, { x: innerX, y: artY, w: innerW, h: artH }, pal, rand, t, almanac.moon.phase);

        // Subtle live weather motes drifting across the artwork box
        const cond = weather.condition;
        if (cond === 'rain' || cond === 'heavy_rain' || cond === 'storm' || cond === 'snow') {
          ctx.save();
          ctx.beginPath();
          ctx.rect(innerX, artY, innerW, artH);
          ctx.clip();
          for (let i = 0; i < ambientMotes.length; i++) {
            const m = ambientMotes[i];
            m.y += m.speed * dt * (cond === 'snow' ? 0.6 : 4.2);
            if (m.y > 1) { m.y = 0; m.x = Math.random(); }
            const mx = innerX + m.x * innerW;
            const my = artY + m.y * artH;
            ctx.fillStyle = pal.paper;
            ctx.strokeStyle = pal.paper;
            ctx.globalAlpha = cond === 'snow' ? 0.72 : 0.35;
            if (cond === 'snow') {
              ctx.beginPath();
              ctx.arc(mx, my, m.r, 0, Math.PI * 2);
              ctx.fill();
            } else {
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(mx, my);
              ctx.lineTo(mx - 2, my + 10);
              ctx.stroke();
            }
          }
          ctx.restore();
        }

        // Bottom Poetic / Curated Quote Footer (supports multi-channel quotes, zero overflow)
        const quote = window.LF.quotes
          ? window.LF.quotes.getQuote({
              workId: 'daily',
              condition: weather.condition,
              hour: weather.hour,
              dateKey: almanac.dateKey,
              almanacVerse: almanac.verse
            })
          : { text: almanac.verse.line, en: '', source: almanac.verse.author };

        const footY = artY + artH + Math.round(h * 0.032);
        const verseSize = Math.max(14, Math.round(minD * 0.029));
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = pal.ink;
        ctx.font = '400 ' + verseSize + 'px "Songti SC", "STSong", "Noto Serif SC", Georgia, serif';

        const verseLines = wrapVerseLines(ctx, quote.text, innerW);
        for (let i = 0; i < verseLines.length; i++) {
          ctx.fillText(verseLines[i], innerX, footY + i * (verseSize * 1.42));
        }

        // Edition number & author at very bottom
        const botY = h - pad - Math.round(minD * 0.044);
        const smallSize = Math.max(10, Math.round(minD * 0.0175));
        ctx.font = '400 ' + smallSize + 'px -apple-system, "PingFang SC", sans-serif';
        ctx.fillStyle = pal.sub;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        ctx.fillText('— ' + quote.source + '  ·  ' + almanac.moon.name, innerX, botY);

        ctx.textAlign = 'right';
        ctx.fillText('NO. ' + String(almanac.dayOfYear).padStart(3, '0') + ' / 365', innerX + innerW - 34, botY);

        // Square carved seal bottom-right
        drawCarvedSeal(ctx, innerX + innerW - 24, botY - 22, 24, almanac.solarTerm.name[0], pal.primary, pal.paper);
      } else {
        // === LANDSCAPE EXHIBITION POSTER LAYOUT ===
        const innerX = pad + Math.round(minD * 0.045);
        const innerY = pad + Math.round(minD * 0.045);
        const innerH = h - innerY * 2;
        const artW = (w - innerX * 2) * 0.52;

        drawArchetype(ctx, archetype, { x: innerX, y: innerY, w: artW, h: innerH }, pal, rand, t, almanac.moon.phase);

        const colX = innerX + artW + Math.round(w * 0.042);
        const colW = w - innerX - colX;

        const bigSize = Math.round(minD * 0.155);
        ctx.fillStyle = pal.ink;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.font = '300 ' + bigSize + 'px "Didot", "Bodoni 72", Georgia, serif';
        ctx.fillText(String(almanac.day).padStart(2, '0'), colX, innerY - 6);

        const termSize = Math.round(minD * 0.046);
        ctx.fillStyle = pal.primary;
        ctx.font = '500 ' + termSize + 'px "Songti SC", "STSong", serif';
        ctx.fillText(almanac.solarTerm.name + ' · ' + almanac.lunar, colX, innerY + bigSize * 0.94);

        const metaSize = Math.max(11, Math.round(minD * 0.021));
        ctx.fillStyle = pal.sub;
        ctx.font = '400 ' + metaSize + 'px -apple-system, "PingFang SC", sans-serif';
        ctx.fillText(
          almanac.monthEn + ' ' + almanac.year + ' · ' + almanac.weekday + ' · ' + weather.cityName + ' ' + weather.tempC + '°',
          colX,
          innerY + bigSize * 0.94 + termSize * 1.4
        );

        // Editorial hairline divider & astronomical note bridging upper & lower typography
        const midRuleY = innerY + innerH * 0.48;
        ctx.strokeStyle = pal.ink;
        ctx.globalAlpha = 0.16;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(colX, midRuleY);
        ctx.lineTo(colX + colW, midRuleY);
        ctx.stroke();
        ctx.globalAlpha = 1;

        ctx.fillStyle = pal.sub;
        ctx.font = '400 ' + Math.max(10, Math.round(minD * 0.018)) + 'px -apple-system, "PingFang SC", sans-serif';
        ctx.fillText(
          almanac.solarTerm.en.toUpperCase() + '  ·  ' + almanac.moon.name + ' ' + almanac.moon.illumination + '%',
          colX,
          midRuleY + 12
        );

        // Measured, cleanly wrapped quote (supports multi-channel quotes, guaranteed inside colW!)
        const lQuote = window.LF.quotes
          ? window.LF.quotes.getQuote({
              workId: 'daily',
              condition: weather.condition,
              hour: weather.hour,
              dateKey: almanac.dateKey,
              almanacVerse: almanac.verse
            })
          : { text: almanac.verse.line, en: '', source: almanac.verse.author };

        const verseSize = Math.max(14, Math.round(minD * 0.030));
        ctx.fillStyle = pal.ink;
        ctx.font = '400 ' + verseSize + 'px "Songti SC", "STSong", serif';
        const verseLines = wrapVerseLines(ctx, lQuote.text, colW - 4);
        const verseY = innerY + innerH * 0.60;
        for (let i = 0; i < verseLines.length; i++) {
          ctx.fillText(verseLines[i], colX, verseY + i * (verseSize * 1.46));
        }

        // Bottom metadata + carved vermilion seal
        ctx.fillStyle = pal.sub;
        ctx.font = '400 ' + metaSize + 'px -apple-system, "PingFang SC", sans-serif';
        ctx.textBaseline = 'bottom';
        const srcShort = lQuote.source.length > 18 ? lQuote.source.slice(0, 17) + '…' : lQuote.source;
        ctx.fillText(
          '— ' + srcShort + '  ·  NO. ' + String(almanac.dayOfYear).padStart(3, '0') + '/365',
          colX,
          innerY + innerH
        );

        drawCarvedSeal(ctx, colX + colW - 26, innerY + innerH - 25, 26, almanac.solarTerm.name[0], pal.primary, pal.paper);
      }
    }

    return {
      id: 'daily',
      title: '今日展签',
      subtitle: '每日一签 · 节气与月相海报',
      render
    };
  }

  window.LF.createDailyArt = createDailyArt;
})();
