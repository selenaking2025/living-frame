(function () {
  window.LF = window.LF || {};

  function hexToRgb(hex) {
    const v = parseInt(hex.slice(1), 16);
    return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpHex(hexA, hexB, t) {
    const a = hexToRgb(hexA);
    const b = hexToRgb(hexB);
    const r = Math.round(lerp(a[0], b[0], t));
    const g = Math.round(lerp(a[1], b[1], t));
    const bl = Math.round(lerp(a[2], b[2], t));
    return 'rgb(' + r + ',' + g + ',' + bl + ')';
  }

  const SKY_THEMES = {
    night: { top: '#0D1326', mid: '#182442', bot: '#29395C', hillFar: '#1A243C', hillNear: '#12192B', bldgFar: '#1B2236', bldgNear: '#121626', sill: '#161118', sillTop: '#29202B', nightness: 1.0 },
    dawn:  { top: '#3B3F6B', mid: '#8C627A', bot: '#E7A585', hillFar: '#4C4366', hillNear: '#322E4B', bldgFar: '#3B3452', bldgNear: '#232036', sill: '#221A20', sillTop: '#3C2F36', nightness: 0.45 },
    day:   { top: '#4D89C4', mid: '#7BB3DE', bot: '#C5DFF0', hillFar: '#5D86A8', hillNear: '#476D8A', bldgFar: '#596E85', bldgNear: '#394A5E', sill: '#2D2422', sillTop: '#4A3B36', nightness: 0.0 },
    dusk:  { top: '#2E3159', mid: '#9A4E68', bot: '#E99B6B', hillFar: '#463759', hillNear: '#2C233F', bldgFar: '#382B4B', bldgNear: '#201930', sill: '#1E161B', sillTop: '#382931', nightness: 0.65 }
  };

  function getSkyPalette(hour) {
    const h = ((hour % 24) + 24) % 24;
    let a, b, t;
    if (h >= 5 && h < 7.5) { a = SKY_THEMES.night; b = SKY_THEMES.dawn; t = (h - 5) / 2.5; }
    else if (h >= 7.5 && h < 10) { a = SKY_THEMES.dawn; b = SKY_THEMES.day; t = (h - 7.5) / 2.5; }
    else if (h >= 10 && h < 16.5) { return SKY_THEMES.day; }
    else if (h >= 16.5 && h < 18.8) { a = SKY_THEMES.day; b = SKY_THEMES.dusk; t = (h - 16.5) / 2.3; }
    else if (h >= 18.8 && h < 20.8) { a = SKY_THEMES.dusk; b = SKY_THEMES.night; t = (h - 18.8) / 2.0; }
    else { return SKY_THEMES.night; }
    t = t * t * (3 - 2 * t);
    return {
      top: lerpHex(a.top, b.top, t),
      mid: lerpHex(a.mid, b.mid, t),
      bot: lerpHex(a.bot, b.bot, t),
      hillFar: lerpHex(a.hillFar, b.hillFar, t),
      hillNear: lerpHex(a.hillNear, b.hillNear, t),
      bldgFar: lerpHex(a.bldgFar, b.bldgFar, t),
      bldgNear: lerpHex(a.bldgNear, b.bldgNear, t),
      sill: lerpHex(a.sill, b.sill, t),
      sillTop: lerpHex(a.sillTop, b.sillTop, t),
      nightness: lerp(a.nightness, b.nightness, t)
    };
  }

  function createPixelArt() {
    const off = document.createElement('canvas');
    const octx = off.getContext('2d');
    const rand = window.LF.almanac.mulberry32(7731);

    // Pre-generate cityscape buildings & windows in normalized coordinates
    const buildings = [];
    let cursorX = -0.02;
    let idx = 0;
    while (cursorX < 1.05) {
      const bw = 0.08 + rand() * 0.095;
      const bh = 0.16 + rand() * 0.24;
      const roofType = rand() > 0.55 ? 'gable' : rand() > 0.5 ? 'tank' : 'flat';
      const cols = Math.max(2, Math.floor(bw * 34));
      const rows = Math.max(3, Math.floor(bh * 34));
      const wins = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          wins.push({
            r,
            c,
            threshold: 0.18 + rand() * 0.72,
            warm: rand() > 0.22,
            seed: rand() * 100
          });
        }
      }
      buildings.push({
        x: cursorX,
        w: bw,
        h: bh,
        roofType,
        cols,
        rows,
        wins,
        layer: idx % 3 === 0 ? 'far' : 'near'
      });
      cursorX += bw * (0.72 + rand() * 0.25);
      idx++;
    }

    const stars = [];
    for (let i = 0; i < 42; i++) {
      stars.push({ x: rand(), y: 0.04 + rand() * 0.38, phase: rand() * Math.PI * 2, bright: rand() > 0.65 });
    }

    const clouds = [];
    for (let i = 0; i < 6; i++) {
      clouds.push({ x: rand(), y: 0.12 + rand() * 0.24, w: 0.14 + rand() * 0.16, h: 0.035 + rand() * 0.025, speed: 0.004 + rand() * 0.006 });
    }

    const glassDrops = [];
    for (let i = 0; i < 36; i++) {
      glassDrops.push({ x: rand(), y: rand(), speed: 0.04 + rand() * 0.09, size: rand() > 0.65 ? 2 : 1 });
    }

    const rain = [];
    for (let i = 0; i < 85; i++) {
      rain.push({ x: rand(), y: rand(), len: 4 + Math.floor(rand() * 5), speed: 0.8 + rand() * 0.7 });
    }

    const snow = [];
    for (let i = 0; i < 70; i++) {
      snow.push({ x: rand(), y: rand(), speed: 0.08 + rand() * 0.09, phase: rand() * Math.PI * 2 });
    }

    const fireflies = [];
    for (let i = 0; i < 16; i++) {
      fireflies.push({ x: 0.08 + rand() * 0.84, y: 0.64 + rand() * 0.22, phase: rand() * Math.PI * 2 });
    }

    let lastT = 0;
    let flash = 0;

    function render(ctx, w, h, t, env) {
      const dt = lastT ? Math.min(0.05, t - lastT) : 0.016;
      lastT = t;

      const isLandscape = w > h;
      const pw = isLandscape ? 240 : 180;
      const ph = isLandscape ? 180 : 240;
      if (off.width !== pw || off.height !== ph) {
        off.width = pw;
        off.height = ph;
      }

      const weather = env.weather;
      const almanac = env.almanac;
      const cond = weather.condition;
      const pal = getSkyPalette(weather.hour);
      const isRaining = cond === 'rain' || cond === 'heavy_rain' || cond === 'storm';
      const isSnowing = cond === 'snow';
      const isFoggy = cond === 'fog';
      const isOvercast = cond === 'cloudy' || isRaining || isFoggy;

      const g = octx;
      g.imageSmoothingEnabled = false;

      // 1. Banded Pixel Sky
      const bands = 10;
      const horizonY = Math.floor(ph * 0.66);
      for (let i = 0; i < bands; i++) {
        const ratio = i / (bands - 1);
        const y0 = Math.floor((i / bands) * horizonY);
        const y1 = Math.ceil(((i + 1) / bands) * horizonY);
        const col = ratio < 0.5
          ? lerpHex(pal.top, pal.mid, ratio * 2)
          : lerpHex(pal.mid, pal.bot, (ratio - 0.5) * 2);
        g.fillStyle = col;
        g.fillRect(0, y0, pw, y1 - y0 + 1);
      }

      // Overcast atmospheric mute
      if (isOvercast) {
        g.fillStyle = pal.nightness > 0.5 ? 'rgba(18, 25, 38, 0.35)' : 'rgba(130, 145, 160, 0.32)';
        g.fillRect(0, 0, pw, horizonY);
      }

      // Lightning flash on storm
      if (cond === 'storm') {
        if (flash > 0) flash = Math.max(0, flash - dt * 3.2);
        else if (Math.random() < dt * 0.2) flash = 1;
        if (flash > 0) {
          g.fillStyle = 'rgba(235, 242, 255, ' + (flash * 0.35) + ')';
          g.fillRect(0, 0, pw, ph);
        }
      }

      // 2. Twinkling Pixel Stars
      if (pal.nightness > 0.45 && !isFoggy && cond !== 'storm') {
        for (let i = 0; i < stars.length; i++) {
          const s = stars[i];
          const tw = 0.35 + 0.65 * Math.sin(t * 2.1 + s.phase);
          if (tw < 0.45) continue;
          g.fillStyle = s.bright
            ? 'rgba(255, 246, 214, ' + (pal.nightness * tw) + ')'
            : 'rgba(210, 228, 255, ' + (pal.nightness * tw * 0.8) + ')';
          g.fillRect(Math.floor(s.x * pw), Math.floor(s.y * ph), 1, 1);
        }
      }

      // 3. Pixel Moon or Sun
      const orbX = Math.floor(pw * (pal.nightness > 0.5 ? 0.76 : 0.26));
      const orbY = Math.floor(ph * 0.18);
      if (pal.nightness > 0.5 && !isFoggy) {
        // Pixel Moon with circular dithered moonlight glow & crescent cutout
        const r = 9;
        const haloR = r + 4;
        g.fillStyle = 'rgba(246, 238, 212, 0.13)';
        for (let dy = -haloR; dy <= haloR; dy++) {
          for (let dx = -haloR; dx <= haloR; dx++) {
            const d2 = dx * dx + dy * dy;
            if (d2 <= haloR * haloR && d2 > r * r && ((dx + dy) & 1) === 0) {
              g.fillRect(orbX + dx, orbY + dy, 1, 1);
            }
          }
        }
        g.fillStyle = '#F5ECD2';
        for (let dy = -r; dy <= r; dy++) {
          for (let dx = -r; dx <= r; dx++) {
            if (dx * dx + dy * dy <= r * r) {
              const phaseShift = Math.cos(almanac.moon.phase * Math.PI * 2) * (r * 1.15);
              const inShadow = Math.abs(almanac.moon.phase - 0.5) > 0.08 &&
                (dx - phaseShift) * (dx - phaseShift) + (dy + 1) * (dy + 1) <= (r * 0.92) * (r * 0.92);
              if (!inShadow) g.fillRect(orbX + dx, orbY + dy, 1, 1);
            }
          }
        }
      } else if (pal.nightness <= 0.5 && !isRaining && !isFoggy) {
        const r = 8;
        g.fillStyle = weather.hour >= 16.5 || weather.hour < 8.5 ? '#F6B87A' : '#FFF4CF';
        for (let dy = -r; dy <= r; dy++) {
          for (let dx = -r; dx <= r; dx++) {
            if (dx * dx + dy * dy <= r * r) g.fillRect(orbX + dx, orbY + dy, 1, 1);
          }
        }
      }

      // 4. Drifting Pixel Clouds
      const cloudCol = pal.nightness > 0.55
        ? 'rgba(58, 72, 102, 0.52)'
        : weather.hour >= 16.5 || weather.hour < 8.5
        ? 'rgba(242, 188, 160, 0.58)'
        : 'rgba(248, 250, 255, 0.72)';
      g.fillStyle = cloudCol;
      for (let i = 0; i < clouds.length; i++) {
        const c = clouds[i];
        const cx = Math.floor((((c.x + t * c.speed) % 1.3) - 0.15) * pw);
        const cy = Math.floor(c.y * ph);
        const cw = Math.floor(c.w * pw);
        const ch = Math.floor(c.h * ph);
        g.fillRect(cx, cy, cw, ch);
        g.fillRect(cx + 4, cy - 3, Math.floor(cw * 0.65), 3);
        g.fillRect(cx + Math.floor(cw * 0.2), cy - 5, Math.floor(cw * 0.35), 2);
      }

      // 5. Distant Hills + Mt Silhouette
      g.fillStyle = pal.hillFar;
      for (let x = 0; x < pw; x++) {
        const nx = x / pw;
        const peak = Math.max(0, 1 - Math.abs(nx - 0.68) * 3.8) * (ph * 0.14);
        const roll = Math.sin(nx * 5.2 + 0.6) * (ph * 0.03) + Math.sin(nx * 11) * 2;
        const y = Math.floor(ph * 0.56 - peak - roll);
        g.fillRect(x, y, 1, ph - y);
      }

      // Distant sea bay shimmer
      const seaY = Math.floor(ph * 0.59);
      g.fillStyle = pal.nightness > 0.5 ? '#1B2A48' : '#5882A8';
      g.fillRect(0, seaY, pw, ph - seaY);
      // Shimmer pixels
      g.fillStyle = pal.nightness > 0.5 ? 'rgba(245, 224, 175, 0.38)' : 'rgba(255, 248, 225, 0.45)';
      for (let i = 0; i < 14; i++) {
        const sy = seaY + 3 + i * 2;
        const sx = orbX - 10 + Math.floor(Math.sin(t * 1.6 + i) * 6);
        g.fillRect(sx, sy, 6 + (i % 5) * 2, 1);
      }

      // 6. Elevated Railway Viaduct + Glowing Commuter Train!
      const bridgeY = Math.floor(ph * 0.65);
      g.fillStyle = pal.hillNear;
      g.fillRect(0, bridgeY, pw, 4);
      for (let px = 8; px < pw; px += 22) {
        g.fillRect(px, bridgeY + 4, 4, ph - bridgeY);
      }
      // Commuter train passes every 16 seconds
      const trainCycle = (t % 16) / 16;
      if (trainCycle < 0.42) {
        const trainX = Math.floor(-68 + (trainCycle / 0.42) * (pw + 136));
        // 3 train cars
        for (let car = 0; car < 3; car++) {
          const cx = trainX + car * 21;
          g.fillStyle = pal.nightness > 0.4 ? '#2B3654' : '#CFD8E3';
          g.fillRect(cx, bridgeY - 5, 19, 5);
          // Warm interior windows
          g.fillStyle = pal.nightness > 0.35 ? '#FFE599' : '#6D8AA8';
          g.fillRect(cx + 2, bridgeY - 4, 3, 2);
          g.fillRect(cx + 7, bridgeY - 4, 3, 2);
          g.fillRect(cx + 12, bridgeY - 4, 3, 2);
        }
        // Headlight glow
        if (pal.nightness > 0.35) {
          g.fillStyle = 'rgba(255, 232, 165, 0.45)';
          g.fillRect(trainX + 61, bridgeY - 3, 8, 2);
        }
      }

      // 7. Cozy Hillside Town Skyline + Living Windows
      const groundY = Math.floor(ph * 0.87);
      const drawBuildingLayer = function (targetLayer) {
        for (let i = 0; i < buildings.length; i++) {
          const b = buildings[i];
          if (b.layer !== targetLayer) continue;
          const bx = Math.floor(b.x * pw);
          const bw = Math.floor(b.w * pw);
          const bh = Math.floor(b.h * ph);
          const by = groundY - bh;

          g.fillStyle = targetLayer === 'far' ? pal.bldgFar : pal.bldgNear;
          g.fillRect(bx, by, bw, bh + 12);

          // Roof details
          if (b.roofType === 'gable') {
            for (let row = 0; row < 5; row++) {
              g.fillRect(bx + row, by - row - 1, Math.max(2, bw - row * 2), 1);
            }
          } else if (b.roofType === 'tank') {
            g.fillRect(bx + 3, by - 4, 4, 4);
            g.fillRect(bx + bw - 5, by - 7, 1, 7);
            // Blinking red aircraft beacon at night
            if (pal.nightness > 0.4 && Math.sin(t * 2.5 + i) > 0.2) {
              g.fillStyle = '#FF5A52';
              g.fillRect(bx + bw - 5, by - 8, 1, 1);
            }
          }

          // Snow cap on rooftops
          if (isSnowing) {
            g.fillStyle = pal.nightness > 0.5 ? '#C8D6E8' : '#F4F8FC';
            g.fillRect(bx, by, bw, 2);
          }

          // Individual apartment windows turning on/off with time of day!
          const litFactor = pal.nightness;
          const cellW = Math.max(3, Math.floor((bw - 4) / b.cols));
          const cellH = Math.max(4, Math.floor((bh - 6) / b.rows));
          for (let j = 0; j < b.wins.length; j++) {
            const win = b.wins[j];
            const wx = bx + 2 + win.c * cellW;
            const wy = by + 4 + win.r * cellH;
            if (wx + 2 >= bx + bw - 1 || wy + 2 >= groundY - 2) continue;

            // Slow subtle toggle so the town feels inhabited
            const habit = 0.5 + 0.5 * Math.sin(t * 0.04 + win.seed);
            const isLit = litFactor > 0.28 && (win.threshold < litFactor * 0.92) && habit > 0.22;
            if (isLit) {
              g.fillStyle = win.warm ? '#F6CA74' : '#AEDAF2';
              g.fillRect(wx, wy, 2, 2);
            } else {
              g.fillStyle = pal.nightness > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(25,35,55,0.22)';
              g.fillRect(wx, wy, 2, 2);
            }
          }
        }
      };

      drawBuildingLayer('far');
      drawBuildingLayer('near');

      // Utility pole + sagging wire silhouette
      const poleX = Math.floor(pw * 0.14);
      g.fillStyle = '#0D101B';
      g.fillRect(poleX, Math.floor(ph * 0.48), 2, Math.floor(ph * 0.4));
      g.fillRect(poleX - 6, Math.floor(ph * 0.51), 14, 1);
      g.fillRect(poleX - 4, Math.floor(ph * 0.55), 10, 1);
      for (let x = 0; x < pw; x++) {
        const sag = Math.sin((x / pw) * Math.PI) * 9;
        const wy = Math.floor(ph * 0.51 + sag);
        if (x % 2 === 0) g.fillRect(x, wy, 2, 1);
      }

      // 8. Outdoor Weather (Rain / Snow / Fireflies — continuously scaled to real precipIntensity)
      const pInt = typeof weather.precipIntensity === 'number' && weather.precipIntensity > 0
        ? weather.precipIntensity
        : (cond === 'rain' ? 0.58 : 0.9);
      if (isRaining) {
        const rCount = Math.max(14, Math.min(rain.length, Math.round(rain.length * pInt)));
        g.fillStyle = pal.nightness > 0.5 ? 'rgba(182, 210, 240, 0.45)' : 'rgba(220, 232, 245, 0.55)';
        for (let i = 0; i < rCount; i++) {
          const r = rain[i];
          r.y += r.speed * dt;
          r.x -= r.speed * dt * 0.18;
          if (r.y > 0.88) { r.y = 0; r.x = Math.random() * 1.15; }
          if (r.x < 0) r.x += 1.1;
          const rx = Math.floor(r.x * pw);
          const ry = Math.floor(r.y * ph);
          for (let k = 0; k < r.len; k++) {
            g.fillRect(rx - Math.floor(k * 0.25), ry + k, 1, 1);
          }
        }
      } else if (isSnowing) {
        const sCount = Math.max(18, Math.min(snow.length, Math.round(snow.length * Math.max(0.35, pInt))));
        g.fillStyle = 'rgba(244, 249, 255, 0.88)';
        for (let i = 0; i < sCount; i++) {
          const sf = snow[i];
          sf.y += sf.speed * dt;
          sf.x += Math.sin(t * 1.2 + sf.phase) * 0.02 * dt;
          if (sf.y > 0.87) { sf.y = 0; sf.x = Math.random(); }
          g.fillRect(Math.floor(sf.x * pw), Math.floor(sf.y * ph), 1, 1);
        }
      } else if (pal.nightness > 0.45) {
        // Gentle fireflies / dusk motes
        for (let i = 0; i < fireflies.length; i++) {
          const f = fireflies[i];
          const glow = 0.2 + 0.8 * Math.max(0, Math.sin(t * 1.8 + f.phase));
          g.fillStyle = 'rgba(255, 224, 130, ' + (glow * 0.85) + ')';
          const fx = Math.floor((f.x + Math.sin(t * 0.5 + f.phase) * 0.025) * pw);
          const fy = Math.floor((f.y + Math.cos(t * 0.7 + f.phase) * 0.02) * ph);
          g.fillRect(fx, fy, 1, 1);
        }
      }

      // Fog veil
      if (isFoggy) {
        g.fillStyle = pal.nightness > 0.5 ? 'rgba(62, 78, 102, 0.32)' : 'rgba(225, 232, 238, 0.42)';
        g.fillRect(0, Math.floor(ph * 0.42), pw, Math.floor(ph * 0.46));
      }

      // 9. Windowpane Glass Raindrops + Subtle Reflections
      if (isRaining) {
        const dropCount = Math.max(6, Math.min(glassDrops.length, Math.round(glassDrops.length * pInt)));
        for (let i = 0; i < dropCount; i++) {
          const gd = glassDrops[i];
          gd.y += gd.speed * dt;
          if (gd.y > 0.85) { gd.y = 0.02; gd.x = Math.random(); }
          const gx = Math.floor(gd.x * pw);
          const gy = Math.floor(gd.y * ph);
          g.fillStyle = 'rgba(210, 232, 255, 0.42)';
          g.fillRect(gx, gy, gd.size, gd.size + 1);
          g.fillStyle = 'rgba(255, 255, 255, 0.75)';
          g.fillRect(gx, gy, 1, 1);
        }
      }

      // 10. Cozy Wooden Indoor Windowsill + Potted Plant + Steaming Tea Cup
      const sillY = Math.floor(ph * 0.87);
      // Window side mullions
      g.fillStyle = pal.sill;
      g.fillRect(0, 0, 5, ph);
      g.fillRect(pw - 5, 0, 5, ph);
      g.fillRect(0, 0, pw, 5);
      // Sill ledge
      g.fillStyle = pal.sillTop;
      g.fillRect(0, sillY, pw, 4);
      g.fillStyle = pal.sill;
      g.fillRect(0, sillY + 4, pw, ph - sillY - 4);

      // Potted plant on left windowsill
      const plantX = 18;
      g.fillStyle = '#9C523E';
      g.fillRect(plantX, sillY - 8, 11, 8);
      g.fillStyle = '#B8644D';
      g.fillRect(plantX - 1, sillY - 10, 13, 2);
      const sway = Math.round(Math.sin(t * 1.4) * 1);
      g.fillStyle = '#3C6E4E';
      g.fillRect(plantX + 4, sillY - 17, 2, 7);
      g.fillRect(plantX + 1 + sway, sillY - 16, 4, 3);
      g.fillRect(plantX + 6 + sway, sillY - 19, 5, 3);
      g.fillStyle = '#58946B';
      g.fillRect(plantX + 2 + sway, sillY - 21, 5, 3);

      // Steaming ceramic mug on right windowsill
      const mugX = pw - 34;
      g.fillStyle = '#DFD5C5';
      g.fillRect(mugX, sillY - 7, 8, 7);
      g.fillStyle = '#B8AD9E';
      g.fillRect(mugX + 8, sillY - 6, 2, 4);
      // Animated curling pixel steam
      g.fillStyle = 'rgba(245, 240, 232, 0.55)';
      for (let s = 0; s < 3; s++) {
        const sy = sillY - 10 - Math.floor(((t * 6 + s * 4) % 12));
        const sx = mugX + 2 + s * 2 + Math.round(Math.sin(t * 2.5 + s + sy * 0.4));
        g.fillRect(sx, sy, 1, 2);
      }

      // Blit crisp pixel art to Retina display
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(off, 0, 0, pw, ph, 0, 0, w, h);
      ctx.restore();
    }

    return {
      id: 'pixel',
      title: '窗外有城',
      subtitle: '像素雨窗 · 昼夜与天气窗景',
      render
    };
  }

  window.LF.createPixelArt = createPixelArt;
})();
