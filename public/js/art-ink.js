(function () {
  window.LF = window.LF || {};

  // Color helpers
  function hexToRgb(hex) {
    const v = parseInt(hex.slice(1), 16);
    return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpColor(hexA, hexB, t, alpha) {
    const a = hexToRgb(hexA);
    const b = hexToRgb(hexB);
    const r = Math.round(lerp(a[0], b[0], t));
    const g = Math.round(lerp(a[1], b[1], t));
    const bl = Math.round(lerp(a[2], b[2], t));
    return alpha === undefined ? 'rgb(' + r + ',' + g + ',' + bl + ')' : 'rgba(' + r + ',' + g + ',' + bl + ',' + alpha + ')';
  }

  // Time-of-day ink palettes
  const PALETTES = {
    dawn: {
      skyTop: '#D9CFC7',
      skyMid: '#EAE0D3',
      skyBot: '#F2E5D5',
      sun: '#C95A42',
      mist: '#F4EAE0',
      waterTop: '#DDD5CA',
      waterBot: '#C7BFB5',
      inkFar: '#9498A3',
      inkMid: '#5E6570',
      inkNear: '#2D343E',
      inkClose: '#1D2228',
      text: '#36322E',
      isNight: false
    },
    day: {
      skyTop: '#E5E1D6',
      skyMid: '#EFECE2',
      skyBot: '#F6F3EA',
      sun: '#C54B36',
      mist: '#F6F4EC',
      waterTop: '#E2DFD5',
      waterBot: '#CFCBC0',
      inkFar: '#A3A8AA',
      inkMid: '#687174',
      inkNear: '#353E42',
      inkClose: '#1C2225',
      text: '#2F2C28',
      isNight: false
    },
    dusk: {
      skyTop: '#7B6D78',
      skyMid: '#C59A7E',
      skyBot: '#E6C29C',
      sun: '#C84C31',
      mist: '#E8CCA8',
      waterTop: '#B08F7A',
      waterBot: '#5E535B',
      inkFar: '#6C5D68',
      inkMid: '#4A3F4A',
      inkNear: '#2A252E',
      inkClose: '#18151B',
      text: '#F0E4D4',
      isNight: false
    },
    night: {
      skyTop: '#101722',
      skyMid: '#192434',
      skyBot: '#273548',
      sun: '#ECE7D8',
      mist: '#33445A',
      waterTop: '#1E2C3E',
      waterBot: '#0E1520',
      inkFar: '#2E3D52',
      inkMid: '#1F2C3D',
      inkNear: '#131C28',
      inkClose: '#0B1018',
      text: '#DCE1E8',
      isNight: true
    }
  };

  function samplePalette(hour) {
    // Smooth transitions across 24 hours
    const h = ((hour % 24) + 24) % 24;
    let a, b, t;
    if (h >= 5 && h < 8) {
      a = PALETTES.night; b = PALETTES.dawn; t = (h - 5) / 3;
    } else if (h >= 8 && h < 10.5) {
      a = PALETTES.dawn; b = PALETTES.day; t = (h - 8) / 2.5;
    } else if (h >= 10.5 && h < 16) {
      return PALETTES.day;
    } else if (h >= 16 && h < 18.5) {
      a = PALETTES.day; b = PALETTES.dusk; t = (h - 16) / 2.5;
    } else if (h >= 18.5 && h < 20.5) {
      a = PALETTES.dusk; b = PALETTES.night; t = (h - 18.5) / 2;
    } else {
      return PALETTES.night;
    }
    // Smoothstep
    t = t * t * (3 - 2 * t);
    return {
      skyTop: lerpColor(a.skyTop, b.skyTop, t),
      skyMid: lerpColor(a.skyMid, b.skyMid, t),
      skyBot: lerpColor(a.skyBot, b.skyBot, t),
      sun: lerpColor(a.sun, b.sun, t),
      mist: lerpColor(a.mist, b.mist, t),
      waterTop: lerpColor(a.waterTop, b.waterTop, t),
      waterBot: lerpColor(a.waterBot, b.waterBot, t),
      inkFar: lerpColor(a.inkFar, b.inkFar, t),
      inkMid: lerpColor(a.inkMid, b.inkMid, t),
      inkNear: lerpColor(a.inkNear, b.inkNear, t),
      inkClose: lerpColor(a.inkClose, b.inkClose, t),
      text: t > 0.5 ? b.text : a.text,
      isNight: h >= 19.2 || h < 6.2
    };
  }

  // Generate subtle procedural rice-paper grain tile once
  let paperPatternCanvas = null;
  function getPaperTile() {
    if (paperPatternCanvas) return paperPatternCanvas;
    const c = document.createElement('canvas');
    c.width = 180;
    c.height = 180;
    const g = c.getContext('2d');
    const rand = window.LF.almanac.mulberry32(90210);
    g.clearRect(0, 0, 180, 180);
    for (let i = 0; i < 650; i++) {
      const x = rand() * 180;
      const y = rand() * 180;
      const len = 2 + rand() * 10;
      const ang = rand() * Math.PI;
      g.strokeStyle = rand() > 0.5 ? 'rgba(90,78,60,0.032)' : 'rgba(255,252,245,0.045)';
      g.lineWidth = 0.7;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      g.stroke();
    }
    paperPatternCanvas = c;
    return c;
  }

  // Deterministic mountain profile curve
  function mountainHeight(nx, seed, amp, base) {
    const s = seed;
    const v =
      Math.sin(nx * 3.1 + s) * 0.48 +
      Math.sin(nx * 6.7 + s * 1.7) * 0.27 +
      Math.sin(nx * 13.4 + s * 2.3) * 0.14 +
      Math.sin(nx * 24.0 + s * 3.1) * 0.06;
    // Slight ridge sharpening for classic Chinese Shan-Shui peak geometry
    const ridge = 1 - Math.abs(Math.sin(nx * 2.4 + s * 0.8));
    return base - (v * 0.6 + (ridge - 0.5) * 0.55) * amp;
  }

  function createInkArt() {
    const rand = window.LF.almanac.mulberry32(4219);
    const rainDrops = [];
    for (let i = 0; i < 110; i++) {
      rainDrops.push({
        x: rand(),
        y: rand(),
        len: 0.025 + rand() * 0.045,
        speed: 0.55 + rand() * 0.55,
        alpha: 0.18 + rand() * 0.35
      });
    }

    const ripples = [];
    for (let i = 0; i < 16; i++) {
      ripples.push({
        x: 0.12 + rand() * 0.76,
        y: 0.77 + rand() * 0.19,
        age: rand(),
        maxR: 12 + rand() * 26
      });
    }

    const snowFlakes = [];
    for (let i = 0; i < 95; i++) {
      snowFlakes.push({
        x: rand(),
        y: rand(),
        r: 1.1 + rand() * 2.3,
        speed: 0.045 + rand() * 0.07,
        drift: rand() * Math.PI * 2,
        alpha: 0.45 + rand() * 0.5
      });
    }

    const stars = [];
    for (let i = 0; i < 55; i++) {
      stars.push({
        x: 0.05 + rand() * 0.9,
        y: 0.04 + rand() * 0.36,
        r: 0.6 + rand() * 1.3,
        phase: rand() * Math.PI * 2
      });
    }

    const birds = [];
    for (let i = 0; i < 5; i++) {
      birds.push({
        offsetX: i * 0.032 + rand() * 0.015,
        offsetY: (rand() - 0.5) * 0.04,
        flapPhase: rand() * Math.PI * 2,
        scale: 0.75 + rand() * 0.45
      });
    }

    const mistBands = [
      { y: 0.46, speed: 0.008, alpha: 0.42, height: 0.12 },
      { y: 0.58, speed: -0.006, alpha: 0.48, height: 0.14 },
      { y: 0.69, speed: 0.009, alpha: 0.36, height: 0.11 }
    ];

    let lightningFlash = 0;
    let lastTime = 0;

    function drawPine(ctx, x, y, scale, color) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineCap = 'round';

      // Trunk slightly gnarled
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-4, -18, 2, -36);
      ctx.quadraticCurveTo(6, -50, 1, -66);
      ctx.stroke();

      // Branches & layered ink needle pads
      const pads = [
        { cx: -14, cy: -28, rx: 14, ry: 4.2 },
        { cx: 15, cy: -36, rx: 16, ry: 4.5 },
        { cx: -12, cy: -48, rx: 13, ry: 4.0 },
        { cx: 12, cy: -56, rx: 12, ry: 3.8 },
        { cx: 1, cy: -68, rx: 11, ry: 4.2 }
      ];
      ctx.lineWidth = 1.6;
      for (let i = 0; i < pads.length; i++) {
        const p = pads[i];
        ctx.beginPath();
        ctx.moveTo(0, p.cy + 4);
        ctx.lineTo(p.cx, p.cy);
        ctx.stroke();

        ctx.beginPath();
        ctx.ellipse(p.cx, p.cy, p.rx, p.ry, (i % 2 ? 0.08 : -0.08), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    function drawBoat(ctx, x, y, scale, inkColor, isNight, t) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.sin(t * 0.9) * 0.025);
      ctx.scale(scale, scale);

      // Hull
      ctx.fillStyle = inkColor;
      ctx.beginPath();
      ctx.moveTo(-26, 0);
      ctx.quadraticCurveTo(-16, 7, 0, 7);
      ctx.quadraticCurveTo(18, 7, 29, -2);
      ctx.quadraticCurveTo(14, 2, -2, 2);
      ctx.quadraticCurveTo(-15, 2, -26, 0);
      ctx.closePath();
      ctx.fill();

      // Bamboo canopy
      ctx.beginPath();
      ctx.moveTo(-12, 1);
      ctx.quadraticCurveTo(-4, -10, 6, 1);
      ctx.closePath();
      ctx.fill();

      // Small fisherman silhouette at stern
      ctx.beginPath();
      ctx.arc(-15, -5, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-19, -5.5);
      ctx.lineTo(-11, -5.5);
      ctx.lineTo(-15, -9);
      ctx.closePath();
      ctx.fill();

      // Warm lantern at prow during dusk/night
      if (isNight) {
        const flicker = 0.85 + 0.15 * Math.sin(t * 7.3);
        const grad = ctx.createRadialGradient(21, -5, 0.5, 21, -5, 22);
        grad.addColorStop(0, 'rgba(255, 198, 118, ' + (0.9 * flicker) + ')');
        grad.addColorStop(0.35, 'rgba(235, 128, 66, ' + (0.38 * flicker) + ')');
        grad.addColorStop(1, 'rgba(235, 128, 66, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(21, -5, 22, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FFE4A8';
        ctx.beginPath();
        ctx.arc(21, -5, 2.0, 0, Math.PI * 2);
        ctx.fill();

        // Water reflection of lantern
        ctx.fillStyle = 'rgba(245, 166, 92, ' + (0.28 * flicker) + ')';
        ctx.fillRect(16, 11, 10, 2);
        ctx.fillRect(18, 16, 6, 1.5);
        ctx.fillRect(19, 21, 4, 1.2);
      }
      ctx.restore();
    }

    const moonOff = document.createElement('canvas');
    const moonCtx = moonOff.getContext('2d');

    function drawMoon(ctx, cx, cy, r, phase, color) {
      ctx.save();
      // Soft halo behind the moon
      const halo = ctx.createRadialGradient(cx, cy, r * 0.4, cx, cy, r * 3.2);
      halo.addColorStop(0, 'rgba(236, 231, 216, 0.22)');
      halo.addColorStop(0.5, 'rgba(200, 214, 235, 0.07)');
      halo.addColorStop(1, 'rgba(200, 214, 235, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 3.2, 0, Math.PI * 2);
      ctx.fill();

      // Render true transparent-backed crescent via destination-out on offscreen canvas
      const size = Math.ceil(r * 2.6);
      if (moonOff.width !== size || moonOff.height !== size) {
        moonOff.width = size;
        moonOff.height = size;
      }
      const mid = size / 2;
      moonCtx.clearRect(0, 0, size, size);
      moonCtx.globalCompositeOperation = 'source-over';
      moonCtx.fillStyle = color;
      moonCtx.beginPath();
      moonCtx.arc(mid, mid, r, 0, Math.PI * 2);
      moonCtx.fill();

      if (Math.abs(phase - 0.5) > 0.06) {
        const shadowOffset = Math.cos(phase * Math.PI * 2) * r * 1.45;
        moonCtx.globalCompositeOperation = 'destination-out';
        moonCtx.fillStyle = '#000';
        moonCtx.beginPath();
        moonCtx.arc(mid + shadowOffset, mid - r * 0.06, r * 0.96, 0, Math.PI * 2);
        moonCtx.fill();
        moonCtx.globalCompositeOperation = 'source-over';
      }

      // Faint earthshine disc on dark side of moon
      ctx.fillStyle = 'rgba(220, 230, 245, 0.07)';
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.98, 0, Math.PI * 2);
      ctx.fill();

      ctx.drawImage(moonOff, cx - mid, cy - mid);
      ctx.restore();
    }

    function render(ctx, w, h, t, env) {
      const dt = lastTime ? Math.min(0.05, t - lastTime) : 0.016;
      lastTime = t;

      const weather = env.weather;
      const almanac = env.almanac;
      const cond = weather.condition;
      const pal = samplePalette(weather.hour);
      const isRaining = cond === 'rain' || cond === 'heavy_rain' || cond === 'storm';
      const isSnowing = cond === 'snow';
      const isFoggy = cond === 'fog';
      const windFactor = Math.max(0.4, Math.min(2.8, (weather.windKmh || 10) / 12));

      // 1. Sky / Xuan Paper Background
      const skyGrad = ctx.createLinearGradient(0, 0, 0, h * 0.78);
      skyGrad.addColorStop(0, pal.skyTop);
      skyGrad.addColorStop(0.55, pal.skyMid);
      skyGrad.addColorStop(1, pal.skyBot);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, h);

      // Storm soft distant lightning
      if (cond === 'storm') {
        if (lightningFlash > 0) {
          lightningFlash = Math.max(0, lightningFlash - dt * 2.8);
        } else if (Math.random() < dt * 0.18) {
          lightningFlash = 0.45;
        }
        if (lightningFlash > 0) {
          ctx.fillStyle = 'rgba(235, 240, 255, ' + (lightningFlash * 0.28) + ')';
          ctx.fillRect(0, 0, w, h * 0.75);
        }
      }

      // 2. Stars at night (when not storm/fog)
      if (pal.isNight && !isFoggy && cond !== 'storm') {
        const starAlphaBase = cond === 'clear' ? 0.85 : 0.35;
        for (let i = 0; i < stars.length; i++) {
          const s = stars[i];
          const tw = 0.45 + 0.55 * Math.sin(t * 1.4 + s.phase);
          ctx.fillStyle = 'rgba(235, 240, 248, ' + (starAlphaBase * tw) + ')';
          ctx.beginPath();
          ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 3. Sun or Lunar-Phase Moon
      const celestialX = w * (pal.isNight ? 0.28 : 0.72);
      const celestialY = h * (pal.isNight ? 0.19 : 0.21);
      const celestialR = Math.min(w, h) * 0.052;
      if (pal.isNight) {
        ctx.save();
        ctx.globalAlpha = isFoggy || isRaining ? 0.42 : 0.95;
        drawMoon(ctx, celestialX, celestialY, celestialR, almanac.moon.phase, pal.sun, pal.skyTop);
        ctx.restore();
      } else if (cond !== 'storm') {
        ctx.save();
        const sunAlpha = cond === 'clear' ? 0.86 : cond === 'partly_cloudy' ? 0.62 : 0.26;
        // Soft aura
        const aura = ctx.createRadialGradient(celestialX, celestialY, celestialR * 0.4, celestialX, celestialY, celestialR * 3.2);
        aura.addColorStop(0, 'rgba(210, 90, 60, ' + (sunAlpha * 0.24) + ')');
        aura.addColorStop(1, 'rgba(210, 90, 60, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(celestialX, celestialY, celestialR * 3.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = sunAlpha;
        ctx.fillStyle = pal.sun;
        ctx.beginPath();
        ctx.arc(celestialX, celestialY, celestialR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 4. Layered Shan-Shui Mountains + Interleaved Drifting Mist
      const waterY = h * 0.74;
      const layers = [
        { seed: 1.4, base: 0.47, amp: 0.145, color: pal.inkFar, alpha: 0.52, mistAfter: 0 },
        { seed: 4.1, base: 0.56, amp: 0.13, color: pal.inkMid, alpha: 0.72, mistAfter: 1 },
        { seed: 7.8, base: 0.65, amp: 0.105, color: pal.inkNear, alpha: 0.88, mistAfter: 2 }
      ];

      for (let L = 0; L < layers.length; L++) {
        const layer = layers[L];
        ctx.save();
        ctx.beginPath();
        const steps = 72;
        ctx.moveTo(0, waterY + 4);
        for (let i = 0; i <= steps; i++) {
          const nx = i / steps;
          const my = mountainHeight(nx, layer.seed, layer.amp, layer.base) * h;
          ctx.lineTo(nx * w, my);
        }
        ctx.lineTo(w, waterY + 4);
        ctx.closePath();

        // Ink wash vertical fade (darker peak, dissolving into valley mist)
        const mGrad = ctx.createLinearGradient(0, (layer.base - layer.amp) * h, 0, waterY);
        mGrad.addColorStop(0, layer.color);
        mGrad.addColorStop(0.75, layer.color);
        mGrad.addColorStop(1, pal.mist);
        ctx.globalAlpha = layer.alpha;
        ctx.fillStyle = mGrad;
        ctx.fill();

        // Subtle snow frosting on ridges when snowing
        if (isSnowing && L >= 1) {
          ctx.strokeStyle = pal.isNight ? 'rgba(220,232,245,0.35)' : 'rgba(255,255,255,0.68)';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          for (let i = 0; i <= steps; i++) {
            const nx = i / steps;
            const my = mountainHeight(nx, layer.seed, layer.amp, layer.base) * h;
            if (i === 0) ctx.moveTo(nx * w, my + 1);
            else ctx.lineTo(nx * w, my + 1);
          }
          ctx.stroke();
        }
        ctx.restore();

        // Interleaved flowing valley mist band
        const mb = mistBands[layer.mistAfter];
        if (mb) {
          const mistBoost = isFoggy ? 1.55 : isRaining ? 1.25 : 1.0;
          ctx.save();
          const drift = ((t * mb.speed * windFactor) % 1 + 1) % 1;
          for (let k = -1; k <= 1; k++) {
            const cx = (drift + k) * w;
            const cy = mb.y * h + Math.sin(t * 0.25 + L) * 5;
            const rx = w * 0.58;
            const ry = mb.height * h;
            const mg = ctx.createRadialGradient(cx, cy, ry * 0.1, cx, cy, rx);
            mg.addColorStop(0, pal.mist);
            mg.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.globalAlpha = Math.min(0.82, mb.alpha * mistBoost);
            ctx.fillStyle = mg;
            ctx.beginPath();
            ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }

      // 5. Tranquil Lake + Soft Mountain Reflections
      const wGrad = ctx.createLinearGradient(0, waterY, 0, h);
      wGrad.addColorStop(0, pal.waterTop);
      wGrad.addColorStop(1, pal.waterBot);
      ctx.fillStyle = wGrad;
      ctx.fillRect(0, waterY, w, h - waterY);

      // Soft horizontal ink shimmer strokes across the lake
      ctx.save();
      ctx.strokeStyle = pal.isNight ? 'rgba(210,224,240,0.12)' : 'rgba(60,65,70,0.09)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 14; i++) {
        const ry = waterY + 10 + (i / 14) * (h - waterY - 14);
        const rx = ((i * 97 + t * (6 + (i % 3) * 3)) % (w * 1.1)) - w * 0.05;
        const len = 28 + (i % 4) * 18;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx + len, ry);
        ctx.stroke();
      }
      ctx.restore();

      // 6. Foreground Rocky Promontory + Pine Trees (Left Corner)
      ctx.save();
      ctx.fillStyle = pal.inkClose;
      ctx.beginPath();
      ctx.moveTo(0, waterY + h * 0.08);
      ctx.quadraticCurveTo(w * 0.14, waterY - h * 0.03, w * 0.28, waterY + h * 0.04);
      ctx.quadraticCurveTo(w * 0.19, waterY + h * 0.08, 0, waterY + h * 0.12);
      ctx.closePath();
      ctx.fill();

      const pineScale = Math.min(w, h) / 680;
      drawPine(ctx, w * 0.09, waterY + h * 0.015, pineScale * 1.15, pal.inkClose);
      drawPine(ctx, w * 0.17, waterY + h * 0.028, pineScale * 0.78, pal.inkNear);
      ctx.restore();

      // 7. Lone Sampan Boat slowly drifting on the lake
      const boatCycle = (t * 0.008 * windFactor) % 1;
      const boatX = w * (0.34 + Math.sin(boatCycle * Math.PI * 2) * 0.24);
      const boatY = waterY + (h - waterY) * 0.42 + Math.sin(t * 0.7) * 1.5;
      const boatScale = Math.min(w, h) / 640;
      drawBoat(ctx, boatX, boatY, boatScale, pal.inkClose, pal.isNight || weather.hour >= 17.5 || weather.hour < 6.5, t);

      // 8. Gliding Ink Birds (clear / cloudy / dawn / dusk)
      if (!isRaining && !isSnowing) {
        const flockProgress = ((t * 0.022) % 1.35) - 0.18;
        ctx.save();
        ctx.strokeStyle = pal.isNight ? 'rgba(215,224,238,0.45)' : pal.inkNear;
        ctx.lineWidth = 1.4;
        ctx.lineCap = 'round';
        for (let i = 0; i < birds.length; i++) {
          const b = birds[i];
          const bx = (flockProgress - b.offsetX) * w;
          const by = h * (0.28 + b.offsetY) + Math.sin(t * 0.7 + i) * 6;
          if (bx < -20 || bx > w + 20) continue;
          const wing = Math.sin(t * 4.2 + b.flapPhase) * 4.2 * b.scale;
          const span = 8.5 * b.scale;
          ctx.beginPath();
          ctx.moveTo(bx - span, by + wing);
          ctx.quadraticCurveTo(bx - span * 0.4, by - 3.5 * b.scale, bx, by);
          ctx.quadraticCurveTo(bx + span * 0.4, by - 3.5 * b.scale, bx + span, by + wing);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 9. Weather Particles: Rain + Lake Ripples OR Snow (density scales continuously with real mm/h intensity!)
      const intensity = typeof weather.precipIntensity === 'number' && weather.precipIntensity > 0
        ? weather.precipIntensity
        : (cond === 'rain' ? 0.58 : cond === 'snow' ? 0.58 : 0.92);

      if (isRaining) {
        const count = Math.max(16, Math.min(rainDrops.length, Math.round(rainDrops.length * intensity)));
        const slant = 0.14 * windFactor;
        ctx.save();
        ctx.strokeStyle = pal.isNight
          ? 'rgba(205, 222, 240, ' + (0.18 + intensity * 0.24) + ')'
          : 'rgba(65, 76, 86, ' + (0.16 + intensity * 0.20) + ')';
        ctx.lineWidth = 0.8 + intensity * 0.45;
        ctx.beginPath();
        for (let i = 0; i < count; i++) {
          const d = rainDrops[i];
          d.y += d.speed * dt * (0.95 + intensity * 0.65);
          d.x -= d.speed * dt * slant;
          if (d.y > 1) {
            d.y = -0.05;
            d.x = Math.random() * 1.15;
          }
          if (d.x < -0.1) d.x += 1.2;
          const rx = d.x * w;
          const ry = d.y * h;
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx - d.len * h * slant, ry + d.len * h);
        }
        ctx.stroke();

        // Concentric water ripples on the lake scaled by precipitation intensity
        const rippleCount = Math.max(4, Math.min(ripples.length, Math.round(ripples.length * intensity)));
        for (let i = 0; i < rippleCount; i++) {
          const rp = ripples[i];
          rp.age += dt * (0.45 + (i % 3) * 0.12);
          if (rp.age >= 1) {
            rp.age = 0;
            rp.x = 0.1 + Math.random() * 0.8;
            rp.y = 0.76 + Math.random() * 0.21;
          }
          const radius = rp.age * rp.maxR;
          ctx.strokeStyle = pal.isNight
            ? 'rgba(215, 228, 242, ' + ((1 - rp.age) * 0.36) + ')'
            : 'rgba(55, 65, 72, ' + ((1 - rp.age) * 0.26) + ')';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(rp.x * w, rp.y * h, radius, radius * 0.26, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      } else if (isSnowing) {
        const sCount = Math.max(20, Math.min(snowFlakes.length, Math.round(snowFlakes.length * Math.max(0.35, intensity))));
        ctx.save();
        for (let i = 0; i < sCount; i++) {
          const sf = snowFlakes[i];
          sf.y += sf.speed * dt;
          sf.x += Math.sin(t * 0.9 + sf.drift) * 0.015 * dt * windFactor;
          if (sf.y > 1.02) {
            sf.y = -0.02;
            sf.x = Math.random();
          }
          ctx.fillStyle = pal.isNight
            ? 'rgba(235, 242, 250, ' + sf.alpha + ')'
            : 'rgba(255, 255, 255, ' + (sf.alpha * 0.92) + ')';
          ctx.beginPath();
          ctx.arc(sf.x * w, sf.y * h, sf.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 10. Subtle Xuan Paper Fiber Overlay
      ctx.save();
      const pat = ctx.createPattern(getPaperTile(), 'repeat');
      if (pat) {
        ctx.fillStyle = pat;
        ctx.fillRect(0, 0, w, h);
      }
      ctx.restore();

      // 11. Minimalist Vertical Calligraphic Title + Vermilion Seal (In upper negative space)
      ctx.save();
      const sealChar = isSnowing ? '雪' : isRaining ? '雨' : isFoggy ? '岚' : pal.isNight ? '月' : '晴';
      const colX = pal.isNight ? w * 0.88 : w * 0.11;
      const startY = h * 0.085;
      const fontSize = Math.max(13, Math.round(Math.min(w, h) * 0.024));
      ctx.font = '400 ' + fontSize + 'px "Songti SC", "STSong", "Noto Serif SC", Georgia, serif';
      ctx.fillStyle = pal.text;
      ctx.globalAlpha = 0.72;
      ctx.textAlign = 'center';

      const colText = almanac.solarTerm.name + '·' + weather.conditionCn;
      for (let i = 0; i < colText.length; i++) {
        ctx.fillText(colText[i], colX, startY + i * (fontSize * 1.28));
      }

      // Carved Vermilion Seal below inscription
      const sealSize = fontSize * 1.35;
      const sealY = startY + colText.length * (fontSize * 1.28) + 8;
      ctx.globalAlpha = 0.88;
      ctx.fillStyle = '#B83B2A';
      ctx.fillRect(colX - sealSize / 2, sealY, sealSize, sealSize);
      ctx.strokeStyle = '#F3E9DD';
      ctx.lineWidth = 1;
      ctx.strokeRect(colX - sealSize / 2 + 2, sealY + 2, sealSize - 4, sealSize - 4);
      ctx.fillStyle = '#F7EFE4';
      ctx.font = '600 ' + Math.round(fontSize * 0.82) + 'px "Songti SC", "STSong", serif';
      ctx.textBaseline = 'middle';
      ctx.fillText(sealChar, colX, sealY + sealSize / 2 + 0.5);
      ctx.restore();
    }

    return {
      id: 'ink',
      title: '山居晴雨',
      subtitle: '东方新水墨 · 实时天象山水',
      render
    };
  }

  window.LF.createInkArt = createInkArt;
})();
