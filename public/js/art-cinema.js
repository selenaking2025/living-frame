(function () {
  window.LF = window.LF || {};

  const STORAGE_SCENE_KEY = 'lf_cinema_scene_v1';

  function createCinemaArt() {
    let sceneMode = 'auto'; // 'auto' | 'express' | 'seaside' | 'cyber'
    try {
      const saved = localStorage.getItem(STORAGE_SCENE_KEY);
      if (saved === 'auto' || saved === 'express' || saved === 'seaside' || saved === 'cyber') {
        sceneMode = saved;
      }
    } catch (e) {}

    const rand = window.LF.almanac.mulberry32(2049);

    // Pre-generated particles for cinema sets
    const rainDrops = [];
    for (let i = 0; i < 110; i++) {
      rainDrops.push({ x: rand(), y: rand(), len: 0.025 + rand() * 0.04, speed: 0.7 + rand() * 0.6 });
    }
    const bokeh = [];
    for (let i = 0; i < 26; i++) {
      bokeh.push({
        x: 0.06 + rand() * 0.88,
        y: 0.35 + rand() * 0.52,
        r: 4 + rand() * 14,
        color: i % 3 === 0 ? '#E8735A' : i % 3 === 1 ? '#57C4C9' : '#F2B866',
        phase: rand() * 6.28
      });
    }
    const snowFlakes = [];
    for (let i = 0; i < 75; i++) {
      snowFlakes.push({ x: rand(), y: rand(), r: 1.2 + rand() * 2.2, speed: 0.08 + rand() * 0.09, phase: rand() * 6.28 });
    }
    const stars = [];
    for (let i = 0; i < 55; i++) {
      stars.push({ x: rand(), y: 0.05 + rand() * 0.42, r: 0.7 + rand() * 1.2, phase: rand() * 6.28 });
    }
    const trees = [];
    for (let i = 0; i < 36; i++) {
      trees.push({ x: i / 36 + rand() * 0.02, h: 0.14 + rand() * 0.12, w: 0.024 + rand() * 0.018 });
    }
    const neonTowers = [];
    for (let i = 0; i < 16; i++) {
      neonTowers.push({
        x: i / 15 - 0.03,
        w: 0.055 + rand() * 0.075,
        h: 0.25 + rand() * 0.45,
        accent: i % 3 === 0 ? '#E86A58' : i % 3 === 1 ? '#4BC6C8' : '#E8B25D',
        hasSign: rand() > 0.42
      });
    }

    // Cached film grain tile
    let grainTile = null;
    function getGrainTile() {
      if (grainTile) return grainTile;
      const c = document.createElement('canvas');
      c.width = 140;
      c.height = 140;
      const g = c.getContext('2d');
      const r = window.LF.almanac.mulberry32(3535);
      for (let i = 0; i < 1200; i++) {
        g.fillStyle = r() > 0.5 ? 'rgba(255,250,240,0.038)' : 'rgba(0,0,0,0.045)';
        g.fillRect(r() * 140, r() * 140, 1.4, 1.4);
      }
      grainTile = c;
      return c;
    }

    function resolveScene(weather) {
      if (sceneMode !== 'auto') return sceneMode;
      const cond = weather.condition;
      const h = weather.hour;
      if (cond === 'rain' || cond === 'heavy_rain' || cond === 'storm' || h >= 20.5 || h < 5) {
        return 'cyber';
      }
      if (cond === 'snow' || cond === 'fog' || cond === 'cloudy') {
        return 'express';
      }
      return 'seaside';
    }

    function drawRoundedRectPath(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    }

    // === SCENE 1: Wes Anderson Symmetrical Vintage Train Window ===
    function renderExpress(ctx, x, y, w, h, t, dt, weather) {
      const cond = weather.condition;
      const isNight = weather.hour >= 19.2 || weather.hour < 6;
      const isDusk = weather.hour >= 16.5 && weather.hour < 19.2;
      const isRaining = cond === 'rain' || cond === 'heavy_rain' || cond === 'storm';
      const isSnowing = cond === 'snow';

      // Subtle rhythmic train car sway
      const clack = Math.sin(t * 7.2) * 0.7 + Math.sin(t * 3.6) * 0.8;

      ctx.save();
      ctx.translate(x, y);

      // Symmetrical Wes Anderson cabin wall (warm mustard-ochre / dusty rose palette)
      const wallColor = isNight ? '#5C3B3A' : '#C9986E';
      const trimColor = isNight ? '#3A2324' : '#7D4E3B';
      const velvetColor = isNight ? '#4A1F28' : '#8C2F39';
      const brassColor = '#D6AE68';

      ctx.fillStyle = wallColor;
      ctx.fillRect(0, 0, w, h);

      // Subtle symmetrical vertical wainscot lines
      ctx.strokeStyle = 'rgba(40, 20, 14, 0.14)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < w; gx += Math.max(18, w / 16)) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }

      // Centered panoramic vintage window frame
      const winW = w * 0.68;
      const winH = h * 0.62;
      const winX = (w - winW) * 0.5;
      const winY = h * 0.17 + clack * 0.4;
      const winR = Math.min(winW, winH) * 0.08;

      // Clip interior scenery inside the train window
      ctx.save();
      drawRoundedRectPath(ctx, winX, winY, winW, winH, winR);
      ctx.clip();

      // Passing Sky
      const sky = ctx.createLinearGradient(0, winY, 0, winY + winH);
      if (isNight) {
        sky.addColorStop(0, '#121932');
        sky.addColorStop(0.6, '#233256');
        sky.addColorStop(1, '#394B6E');
      } else if (isDusk) {
        sky.addColorStop(0, '#5A557A');
        sky.addColorStop(0.55, '#CF8B78');
        sky.addColorStop(1, '#F2C59B');
      } else if (isSnowing || isRaining || cond === 'fog') {
        sky.addColorStop(0, '#8FA2B2');
        sky.addColorStop(1, '#D5DDE3');
      } else {
        sky.addColorStop(0, '#6AA6CE');
        sky.addColorStop(0.65, '#B7DAEA');
        sky.addColorStop(1, '#E6EEF0');
      }
      ctx.fillStyle = sky;
      ctx.fillRect(winX, winY, winW, winH);

      // Night stars
      if (isNight) {
        for (let i = 0; i < stars.length; i++) {
          const s = stars[i];
          const tw = 0.4 + 0.6 * Math.sin(t * 2 + s.phase);
          ctx.fillStyle = 'rgba(255, 248, 224, ' + tw + ')';
          ctx.beginPath();
          ctx.arc(winX + s.x * winW, winY + s.y * winH, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Distant scrolling Alpine Mountains (clipped cleanly for snow caps!)
      const mScroll = (t * 0.045) % 1;
      const horizonY = winY + winH * 0.66;
      const buildMountainPath = function () {
        ctx.beginPath();
        ctx.moveTo(winX, winY + winH);
        for (let i = 0; i <= 60; i++) {
          const nx = i / 60;
          const sx = (nx + mScroll) * Math.PI * 4;
          const peak = Math.abs(Math.sin(sx)) * winH * 0.25 + Math.sin(sx * 2.3) * winH * 0.055;
          ctx.lineTo(winX + nx * winW, horizonY - peak);
        }
        ctx.lineTo(winX + winW, winY + winH);
        ctx.closePath();
      };

      ctx.save();
      buildMountainPath();
      ctx.fillStyle = isNight ? '#1E2C47' : isSnowing ? '#9EB0BE' : '#6F8B9C';
      ctx.fill();
      ctx.clip();

      // Clean Alpine snow caps above snowline (clipped inside mountain silhouette -> zero artifacts!)
      const snowLineY = horizonY - winH * 0.135;
      const snowGrad = ctx.createLinearGradient(0, horizonY - winH * 0.30, 0, snowLineY + 12);
      snowGrad.addColorStop(0, isNight ? 'rgba(220, 232, 248, 0.42)' : 'rgba(253, 251, 248, 0.88)');
      snowGrad.addColorStop(1, isNight ? 'rgba(220, 232, 248, 0)' : 'rgba(253, 251, 248, 0)');
      ctx.fillStyle = snowGrad;
      ctx.fillRect(winX, winY, winW, snowLineY - winY + 12);
      ctx.restore();

      // Midground rolling valley / meadow
      ctx.fillStyle = isNight ? '#16242E' : isSnowing ? '#DCE4EA' : '#53735E';
      ctx.fillRect(winX, horizonY, winW, winY + winH - horizonY);

      // Whizzing Pine Forest Silhouettes
      ctx.fillStyle = isNight ? '#0E1922' : isSnowing ? '#5A6E7A' : '#2C4A3B';
      for (let i = 0; i < trees.length; i++) {
        const tr = trees[i];
        const tx = winX + (((tr.x - t * 0.22) % 1.2 + 1.2) % 1.2 - 0.1) * winW;
        const ty = winY + winH * 0.94;
        const th = tr.h * winH;
        const tw = tr.w * winW;
        ctx.beginPath();
        ctx.moveTo(tx, ty - th);
        ctx.lineTo(tx - tw, ty);
        ctx.lineTo(tx + tw, ty);
        ctx.closePath();
        ctx.fill();
      }

      // Passing telegraph poles every ~2.4s
      const poleX = winX + (1 - ((t * 0.42) % 1)) * (winW + 40) - 20;
      ctx.fillStyle = '#1E1A18';
      ctx.fillRect(poleX, winY, 4, winH);
      ctx.fillRect(poleX - 10, winY + winH * 0.24, 24, 3);

      // Weather outside window
      if (isRaining) {
        ctx.strokeStyle = 'rgba(220, 234, 248, 0.45)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i < 70; i++) {
          const d = rainDrops[i];
          d.y += d.speed * dt * 1.4;
          d.x -= d.speed * dt * 0.45;
          if (d.y > 1) { d.y = 0; d.x = Math.random() * 1.3; }
          if (d.x < -0.1) d.x += 1.3;
          ctx.moveTo(winX + d.x * winW, winY + d.y * winH);
          ctx.lineTo(winX + d.x * winW - 8, winY + d.y * winH + 14);
        }
        ctx.stroke();
      } else if (isSnowing) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        for (let i = 0; i < snowFlakes.length; i++) {
          const sf = snowFlakes[i];
          sf.y += sf.speed * dt;
          sf.x -= 0.16 * dt;
          if (sf.y > 1) sf.y = 0;
          if (sf.x < 0) sf.x = 1;
          ctx.beginPath();
          ctx.arc(winX + sf.x * winW, winY + sf.y * winH, sf.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Window glass subtle diagonal sheen
      const sheen = ctx.createLinearGradient(winX, winY, winX + winW, winY + winH);
      sheen.addColorStop(0, 'rgba(255,255,255,0.12)');
      sheen.addColorStop(0.45, 'rgba(255,255,255,0)');
      sheen.addColorStop(1, 'rgba(255,235,205,0.08)');
      ctx.fillStyle = sheen;
      ctx.fillRect(winX, winY, winW, winH);
      ctx.restore();

      // Brass & mahogany window frame + top valance curtain
      drawRoundedRectPath(ctx, winX, winY, winW, winH, winR);
      ctx.lineWidth = 7;
      ctx.strokeStyle = trimColor;
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.strokeStyle = brassColor;
      ctx.stroke();

      // Symmetrical velvet curtains tucked neatly on left & right of window
      ctx.fillStyle = velvetColor;
      ctx.beginPath();
      ctx.moveTo(winX - 4, winY - 4);
      ctx.lineTo(winX + winW * 0.13, winY - 4);
      ctx.quadraticCurveTo(winX + winW * 0.06, winY + winH * 0.45, winX - 4, winY + winH * 0.72);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(winX + winW + 4, winY - 4);
      ctx.lineTo(winX + winW * 0.87, winY - 4);
      ctx.quadraticCurveTo(winX + winW * 0.94, winY + winH * 0.45, winX + winW + 4, winY + winH * 0.72);
      ctx.closePath();
      ctx.fill();

      // Symmetrical glowing Art-Deco wall sconces flanking the window
      const sconceYs = winY + winH * 0.34;
      const sconceXs = [winX * 0.5, w - winX * 0.5];
      for (let i = 0; i < 2; i++) {
        const sx = sconceXs[i];
        const glow = ctx.createRadialGradient(sx, sconceYs, 2, sx, sconceYs, w * 0.11);
        glow.addColorStop(0, 'rgba(255, 232, 168, 0.85)');
        glow.addColorStop(0.4, 'rgba(244, 186, 102, 0.25)');
        glow.addColorStop(1, 'rgba(244, 186, 102, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(sx, sconceYs, w * 0.11, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = brassColor;
        ctx.fillRect(sx - 3, sconceYs + 4, 6, 12);
        ctx.fillStyle = '#FFF3D4';
        ctx.beginPath();
        ctx.arc(sx, sconceYs, 7, 0, Math.PI * 2);
        ctx.fill();
      }

      // Symmetrical luggage rack brass bar at top & crimson booth table below
      ctx.strokeStyle = brassColor;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(w * 0.12, h * 0.085);
      ctx.lineTo(w * 0.88, h * 0.085);
      ctx.stroke();

      // Vintage tabletop ledge + little ceramic coffee cup right in center!
      const tableY = winY + winH + h * 0.06;
      ctx.fillStyle = trimColor;
      ctx.fillRect(0, tableY, w, h - tableY);
      ctx.fillStyle = brassColor;
      ctx.fillRect(0, tableY, w, 2);

      // Symmetrical little red brass table lamp or book silhouette
      ctx.fillStyle = '#EDE4D4';
      ctx.fillRect(w * 0.5 - 10, tableY - 12, 20, 12);
      ctx.strokeStyle = '#EDE4D4';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(w * 0.5 + 11, tableY - 6, 4, -1.4, 1.4);
      ctx.stroke();

      ctx.restore();
    }

    // === SCENE 2: Seaside Railway Crossing (Ghibli / Shinkai Wind) ===
    function renderSeaside(ctx, x, y, w, h, t, dt, weather) {
      const cond = weather.condition;
      const isNight = weather.hour >= 19.2 || weather.hour < 5.5;
      const isDusk = weather.hour >= 16.5 && weather.hour < 19.2;
      const isRaining = cond === 'rain' || cond === 'heavy_rain' || cond === 'storm';

      ctx.save();
      ctx.translate(x, y);

      // Vibrant Shinkai-inspired sky gradient
      const horizonY = h * 0.56;
      const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
      if (isNight) {
        sky.addColorStop(0, '#0D1730');
        sky.addColorStop(0.6, '#1E3159');
        sky.addColorStop(1, '#3B527A');
      } else if (isDusk) {
        sky.addColorStop(0, '#2F3E72');
        sky.addColorStop(0.48, '#A95E7C');
        sky.addColorStop(0.82, '#E99B6C');
        sky.addColorStop(1, '#FAD39C');
      } else {
        sky.addColorStop(0, '#256DB3');
        sky.addColorStop(0.55, '#59A6DD');
        sky.addColorStop(1, '#C9E7F7');
      }
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, horizonY);

      // Towering luminous summer cumulus clouds along the horizon (separate paths -> zero cutout notches!)
      const drawPuff = function (px, py, pr, col) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fill();
      };
      const drawCloudBank = function (cx, cy, r, lightCol, shadeCol) {
        drawPuff(cx + r * 0.28, cy + r * 0.16, r * 0.84, shadeCol);
        drawPuff(cx - r * 0.45, cy + r * 0.24, r * 0.66, shadeCol);
        drawPuff(cx + r * 0.74, cy + r * 0.34, r * 0.56, shadeCol);
        drawPuff(cx, cy, r * 0.96, lightCol);
        drawPuff(cx - r * 0.62, cy + r * 0.26, r * 0.68, lightCol);
        drawPuff(cx + r * 0.64, cy + r * 0.28, r * 0.60, lightCol);
      };

      const drift = Math.sin(t * 0.08) * w * 0.04;
      const cLight = isNight ? '#34476B' : isDusk ? '#FBE0C4' : '#FFFFFF';
      const cShade = isNight ? '#22314F' : isDusk ? '#B87B87' : '#A9CBE2';
      drawCloudBank(w * 0.72 + drift, horizonY - h * 0.10, Math.min(w, h) * 0.16, cLight, cShade);
      drawCloudBank(w * 0.28 - drift * 0.6, horizonY - h * 0.05, Math.min(w, h) * 0.12, cLight, cShade);

      // Sparkling Pacific Ocean
      const seaH = h * 0.24;
      const sea = ctx.createLinearGradient(0, horizonY, 0, horizonY + seaH);
      if (isNight) {
        sea.addColorStop(0, '#1B2D4F');
        sea.addColorStop(1, '#0F1B33');
      } else if (isDusk) {
        sea.addColorStop(0, '#C27E72');
        sea.addColorStop(1, '#4B4B6E');
      } else {
        sea.addColorStop(0, '#2B80B8');
        sea.addColorStop(1, '#1A5282');
      }
      ctx.fillStyle = sea;
      ctx.fillRect(0, horizonY, w, seaH);

      // Shimmering sunlight/moonlight sparkles on sea
      ctx.fillStyle = isNight ? 'rgba(240, 232, 200, 0.55)' : 'rgba(255, 250, 230, 0.72)';
      for (let i = 0; i < 36; i++) {
        const sy = horizonY + 5 + (i / 36) * (seaH - 12);
        const sx = w * 0.52 + Math.sin(i * 19.3 + t * 1.4) * (w * 0.35);
        const sw = 4 + (i % 5) * 4;
        ctx.globalAlpha = 0.25 + 0.65 * Math.abs(Math.sin(t * 2.1 + i));
        ctx.fillRect(sx, sy, sw, 1.8);
      }
      ctx.globalAlpha = 1;

      // Coastal embankment & railway track
      const trackY = horizonY + seaH;
      ctx.fillStyle = isNight ? '#19202B' : '#4E5861';
      ctx.fillRect(0, trackY, w, h - trackY);
      ctx.fillStyle = isNight ? '#11161F' : '#30373E';
      ctx.fillRect(0, trackY + 6, w, 5);

      // Passing Kamakura / Enoden Coastal Train every 14 seconds!
      const cycle = (t % 14) / 14;
      const trainNear = cycle < 0.36;
      if (trainNear) {
        const trainX = -w * 0.85 + (cycle / 0.36) * (w * 2.1);
        const carW = w * 0.28;
        const carH = h * 0.15;
        const carY = trackY - carH + 6;
        for (let c = 0; c < 3; c++) {
          const cx = trainX + c * (carW + 6);
          ctx.fillStyle = isNight ? '#1C362D' : '#2D6B54';
          ctx.fillRect(cx, carY, carW, carH);
          ctx.fillStyle = isNight ? '#B8A054' : '#F2DE9B';
          ctx.fillRect(cx, carY + carH * 0.58, carW, carH * 0.22);
          // Train windows
          ctx.fillStyle = isNight ? '#FFE59E' : '#DCECF7';
          for (let wi = 0; wi < 4; wi++) {
            ctx.fillRect(cx + 10 + wi * ((carW - 20) / 4), carY + carH * 0.16, (carW - 36) / 4, carH * 0.34);
          }
        }
      }

      // Iconic Japanese Railway Crossing Gate (左前景道口栏杆 + 交替红灯)
      const postX = w * 0.16;
      const postTop = h * 0.28;
      const postBot = h * 0.96;
      ctx.fillStyle = '#E8C547';
      ctx.fillRect(postX - 4, postTop, 8, postBot - postTop);
      ctx.fillStyle = '#1D2024';
      for (let sy = postTop; sy < postBot; sy += 22) {
        ctx.fillRect(postX - 4, sy, 8, 11);
      }

      // X-shaped crossing sign
      ctx.save();
      ctx.translate(postX, postTop + 26);
      ctx.fillStyle = '#1D2024';
      ctx.rotate(0.65);
      ctx.fillRect(-24, -4, 48, 8);
      ctx.rotate(-1.3);
      ctx.fillRect(-24, -4, 48, 8);
      ctx.restore();

      // Alternating red crossing warning lamps when train passes!
      const lampY = postTop + 62;
      const flashA = trainNear && Math.sin(t * 9) > 0;
      const flashB = trainNear && Math.sin(t * 9) <= 0;
      const drawLamp = function (lx, on) {
        ctx.fillStyle = '#1B1E22';
        ctx.beginPath();
        ctx.arc(lx, lampY, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = on ? '#FF4B3E' : '#4A1D1B';
        ctx.beginPath();
        ctx.arc(lx, lampY, 6, 0, Math.PI * 2);
        ctx.fill();
        if (on) {
          const g = ctx.createRadialGradient(lx, lampY, 2, lx, lampY, 28);
          g.addColorStop(0, 'rgba(255, 82, 68, 0.72)');
          g.addColorStop(1, 'rgba(255, 82, 68, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(lx, lampY, 28, 0, Math.PI * 2);
          ctx.fill();
        }
      };
      drawLamp(postX - 16, flashA);
      drawLamp(postX + 16, flashB);

      // Crossing barrier arm (lowers when train passes!)
      const armAngle = trainNear ? 0.04 : -1.18;
      ctx.save();
      ctx.translate(postX + 4, trackY + 12);
      ctx.rotate(armAngle);
      ctx.fillStyle = '#E8C547';
      ctx.fillRect(0, -3, w * 0.56, 6);
      ctx.fillStyle = '#1D2024';
      for (let ax = 12; ax < w * 0.56; ax += 26) {
        ctx.fillRect(ax, -3, 13, 6);
      }
      ctx.restore();

      // Overhead catenary wires
      ctx.strokeStyle = 'rgba(20, 26, 36, 0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.20);
      ctx.quadraticCurveTo(w * 0.5, h * 0.25, w, h * 0.19);
      ctx.moveTo(0, h * 0.25);
      ctx.quadraticCurveTo(w * 0.5, h * 0.30, w, h * 0.24);
      ctx.stroke();

      if (isRaining) {
        ctx.strokeStyle = 'rgba(225, 238, 250, 0.35)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i < 80; i++) {
          const d = rainDrops[i];
          d.y += d.speed * dt * 1.3;
          d.x -= d.speed * dt * 0.2;
          if (d.y > 1) { d.y = 0; d.x = Math.random() * 1.15; }
          ctx.moveTo(d.x * w, d.y * h);
          ctx.lineTo(d.x * w - 4, d.y * h + 16);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    // === SCENE 3: Cyber Rain Noir (Blade Runner Aesthetic) ===
    function renderCyber(ctx, x, y, w, h, t, dt) {
      ctx.save();
      ctx.translate(x, y);

      // Deep teal-amber atmospheric noir sky
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#07121A');
      sky.addColorStop(0.45, '#0F2733');
      sky.addColorStop(0.8, '#1B3A44');
      sky.addColorStop(1, '#091117');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Sweeping distant searchlight beam through fog
      ctx.save();
      const beamX = w * (0.5 + Math.sin(t * 0.28) * 0.28);
      const beamGrad = ctx.createLinearGradient(w * 0.65, h * 0.85, beamX, 0);
      beamGrad.addColorStop(0, 'rgba(130, 224, 232, 0.18)');
      beamGrad.addColorStop(1, 'rgba(130, 224, 232, 0)');
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(w * 0.65, h * 0.85);
      ctx.lineTo(beamX - w * 0.12, 0);
      ctx.lineTo(beamX + w * 0.12, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Megastructure skyline & glowing neon vertical signs
      for (let i = 0; i < neonTowers.length; i++) {
        const tw = neonTowers[i];
        const bx = tw.x * w;
        const bw = tw.w * w;
        const bh = tw.h * h;
        const by = h - bh;
        ctx.fillStyle = i % 2 === 0 ? '#0B1720' : '#0E202B';
        ctx.fillRect(bx, by, bw, bh);

        // Glowing neon strip / vertical billboard
        if (tw.hasSign) {
          const pulse = 0.65 + 0.35 * Math.sin(t * 2.4 + i * 1.7);
          const signX = bx + bw * 0.25;
          const signY = by + bh * 0.15;
          const signH = bh * 0.32;
          ctx.fillStyle = tw.accent;
          ctx.globalAlpha = 0.72 * pulse;
          ctx.fillRect(signX, signY, 5, signH);

          // Soft neon halo bleed into rain mist
          const nh = ctx.createRadialGradient(signX, signY + signH * 0.5, 2, signX, signY + signH * 0.5, bw * 1.1);
          nh.addColorStop(0, tw.accent);
          nh.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.globalAlpha = 0.22 * pulse;
          ctx.fillStyle = nh;
          ctx.beginPath();
          ctx.arc(signX, signY + signH * 0.5, bw * 1.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      }

      // Distant flying spinner taillight gliding across skyline
      const spX = ((t * 0.11) % 1.3 - 0.15) * w;
      const spY = h * (0.34 + Math.sin(t * 0.5) * 0.04);
      ctx.fillStyle = '#FF6A4D';
      ctx.fillRect(spX, spY, 4, 2);
      ctx.fillStyle = 'rgba(255, 106, 77, 0.35)';
      ctx.fillRect(spX - 18, spY, 18, 2);

      // Rain bokeh orbs on wet apartment glass
      for (let i = 0; i < bokeh.length; i++) {
        const b = bokeh[i];
        const a = 0.08 + 0.12 * Math.sin(t * 1.1 + b.phase);
        ctx.fillStyle = b.color;
        ctx.globalAlpha = a;
        ctx.beginPath();
        ctx.arc(b.x * w, b.y * h, b.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Slanted neon-lit rain streaks
      ctx.strokeStyle = 'rgba(170, 224, 232, 0.34)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < rainDrops.length; i++) {
        const d = rainDrops[i];
        d.y += d.speed * dt * 1.45;
        d.x -= d.speed * dt * 0.18;
        if (d.y > 1) { d.y = -0.04; d.x = Math.random() * 1.15; }
        if (d.x < -0.1) d.x += 1.2;
        ctx.moveTo(d.x * w, d.y * h);
        ctx.lineTo(d.x * w - d.len * h * 0.15, d.y * h + d.len * h);
      }
      ctx.stroke();

      // Dark window mullion bars framing the view
      ctx.fillStyle = 'rgba(6, 10, 14, 0.85)';
      ctx.fillRect(w * 0.31, 0, 5, h);
      ctx.fillRect(w * 0.69, 0, 5, h);
      ctx.restore();
    }

    let lastT = 0;

    function render(ctx, w, h, t, env) {
      const dt = lastT ? Math.min(0.05, t - lastT) : 0.016;
      lastT = t;

      const weather = env.weather;
      const almanac = env.almanac;
      const activeScene = resolveScene(weather);

      // Deep 35mm cinema velvet matte backdrop
      ctx.fillStyle = '#0A0B0E';
      ctx.fillRect(0, 0, w, h);

      // CinemaScope letterbox proportions (generous cinema window + subtitle stage below)
      const isPortrait = h >= w;
      const topBar = Math.round(h * (isPortrait ? 0.13 : 0.09));
      const botBar = Math.round(h * (isPortrait ? 0.21 : 0.19));
      const stageH = h - topBar - botBar;

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, topBar, w, stageH);
      ctx.clip();

      if (activeScene === 'express') renderExpress(ctx, 0, topBar, w, stageH, t, dt, weather);
      else if (activeScene === 'seaside') renderSeaside(ctx, 0, topBar, w, stageH, t, dt, weather);
      else renderCyber(ctx, 0, topBar, w, stageH, t, dt);

      // Subtle 35mm celluloid film grain & vignette
      const pat = ctx.createPattern(getGrainTile(), 'repeat');
      if (pat) {
        ctx.save();
        const jx = Math.floor(Math.sin(t * 24) * 18);
        const jy = Math.floor(Math.cos(t * 19) * 18);
        ctx.translate(jx, jy);
        ctx.fillStyle = pat;
        ctx.fillRect(-jx, topBar - jy, w + 40, stageH + 40);
        ctx.restore();
      }

      const vig = ctx.createRadialGradient(w * 0.5, topBar + stageH * 0.5, stageH * 0.32, w * 0.5, topBar + stageH * 0.5, Math.max(w, stageH) * 0.72);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(0,0,0,0.42)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, topBar, w, stageH);
      ctx.restore();

      // Subtle hairline film-gate border
      ctx.strokeStyle = 'rgba(255, 245, 224, 0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, topBar);
      ctx.lineTo(w, topBar);
      ctx.moveTo(0, topBar + stageH);
      ctx.lineTo(w, topBar + stageH);
      ctx.stroke();

      // Top film strip stock stamp
      const minD = Math.min(w, h);
      const stampSize = Math.max(9, Math.round(minD * 0.0155));
      ctx.fillStyle = 'rgba(224, 210, 184, 0.45)';
      ctx.font = '500 ' + stampSize + 'px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const sceneTitle = activeScene === 'express' ? 'GRAND EXPRESS' : activeScene === 'seaside' ? 'SEASIDE CROSSING' : 'NEO-NOIR RAIN';
      ctx.fillText('KODAK 5219 · 35MM · ' + sceneTitle, Math.round(w * 0.05), topBar * 0.54);

      ctx.textAlign = 'right';
      ctx.fillText(weather.cityName + ' · ' + weather.conditionCn + ' ' + weather.tempC + '°', Math.round(w * 0.95), topBar * 0.54);

      // Classic Bilingual Cinema Subtitles in Bottom Letterbox (scene-aware seed!)
      const quote = window.LF.quotes
        ? window.LF.quotes.getQuote({
            workId: 'cinema',
            condition: activeScene === 'express' ? 'snow' : activeScene === 'seaside' ? 'clear' : weather.condition,
            hour: activeScene === 'seaside' ? 14 : activeScene === 'cyber' ? 22 : weather.hour,
            dateKey: almanac.dateKey + '-' + activeScene,
            almanacVerse: almanac.verse
          })
        : { text: almanac.verse.line, en: '', source: almanac.verse.author };

      const subCenterX = w * 0.5;
      const subMaxW = w * 0.88;
      const cnSize = Math.max(14, Math.round(minD * 0.026));
      const enSize = Math.max(11, Math.round(minD * 0.0185));
      const srcSize = Math.max(10, Math.round(minD * 0.016));

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // Chinese subtitle in classic 35mm warm subtitle yellow
      ctx.fillStyle = '#F5E09D';
      ctx.font = '500 ' + cnSize + 'px "Songti SC", "STSong", "PingFang SC", serif';
      const subTopY = topBar + stageH + botBar * 0.28;

      if (ctx.measureText(quote.text).width <= subMaxW) {
        ctx.fillText(quote.text, subCenterX, subTopY);
      } else {
        const comma = quote.text.indexOf('，');
        const split = comma > 3 && comma < quote.text.length - 3 ? comma + 1 : Math.floor(quote.text.length / 2);
        ctx.fillText(quote.text.slice(0, split), subCenterX, subTopY - cnSize * 0.55);
        ctx.fillText(quote.text.slice(split), subCenterX, subTopY + cnSize * 0.65);
      }

      // English subtitle line if available
      if (quote.en) {
        ctx.fillStyle = 'rgba(244, 240, 232, 0.72)';
        ctx.font = 'italic 400 ' + enSize + 'px Georgia, "Times New Roman", serif';
        const enText = quote.en.length > 72 ? quote.en.slice(0, 71) + '…' : quote.en;
        ctx.fillText(enText, subCenterX, topBar + stageH + botBar * 0.62);
      }

      // Film title & year credit
      ctx.fillStyle = 'rgba(205, 198, 186, 0.48)';
      ctx.font = '400 ' + srcSize + 'px -apple-system, "PingFang SC", sans-serif';
      ctx.fillText('— ' + quote.source, subCenterX, topBar + stageH + botBar * 0.84);
    }

    return {
      id: 'cinema',
      title: '胶片剧场',
      subtitle: '35mm 电影窗景 · 经典双语字幕',
      getScene: function () { return sceneMode; },
      setScene: function (s) {
        if (s === 'auto' || s === 'express' || s === 'seaside' || s === 'cyber') {
          sceneMode = s;
          try { localStorage.setItem(STORAGE_SCENE_KEY, s); } catch (e) {}
        }
      },
      render
    };
  }

  window.LF.createCinemaArt = createCinemaArt;
})();
