(function () {
  window.LF = window.LF || {};

  const STORAGE_COAT_KEY = 'lf_cat_coat_v1';

  const COATS = {
    black: { name: '墨墨 · 黑猫', body: '#1A1C22', shade: '#101116', earInner: '#4A363B', eye: '#F4C95D', collar: '#B83D2B', bell: '#E8C568', belly: '#23262E' },
    ginger: { name: '橘子 · 暖橘猫', body: '#D17D42', shade: '#A85C2A', earInner: '#E8A88A', eye: '#709E62', collar: '#2C5C4E', bell: '#F0D078', belly: '#F2DEC4' },
    cream: { name: '雪团 · 奶白猫', body: '#EFEAE0', shade: '#D4CCC0', earInner: '#E8B5B0', eye: '#598AB8', collar: '#B83D2B', bell: '#E8C568', belly: '#FAF7F2' }
  };

  function createCatArt() {
    let coatKey = 'black';
    try {
      const saved = localStorage.getItem(STORAGE_COAT_KEY);
      if (COATS[saved]) coatKey = saved;
    } catch (e) {}

    const rand = window.LF.almanac.mulberry32(9901);

    const stars = [];
    for (let i = 0; i < 45; i++) {
      stars.push({ x: 0.1 + rand() * 0.8, y: 0.08 + rand() * 0.36, r: 0.8 + rand() * 1.3, phase: rand() * 6.28 });
    }
    const rainDrops = [];
    for (let i = 0; i < 75; i++) {
      rainDrops.push({ x: rand(), y: rand(), len: 0.03 + rand() * 0.04, speed: 0.7 + rand() * 0.55 });
    }
    const glassDrops = [];
    for (let i = 0; i < 18; i++) {
      glassDrops.push({ x: 0.14 + rand() * 0.72, y: 0.12 + rand() * 0.52, r: 2 + rand() * 2.5, speed: 0.025 + rand() * 0.04 });
    }
    const snowFlakes = [];
    for (let i = 0; i < 65; i++) {
      snowFlakes.push({ x: rand(), y: rand(), r: 1.4 + rand() * 2.4, speed: 0.05 + rand() * 0.06, phase: rand() * 6.28 });
    }
    const dustMotes = [];
    for (let i = 0; i < 28; i++) {
      dustMotes.push({ x: 0.15 + rand() * 0.7, y: 0.18 + rand() * 0.55, r: 1 + rand() * 1.6, phase: rand() * 6.28 });
    }

    // Petting interaction state
    let petTimer = 0; // seconds remaining in happy purring state
    let purrParticles = [];
    let lastT = 0;

    function getCatBehavior(weather) {
      const cond = weather.condition;
      const h = weather.hour;
      if (cond === 'rain' || cond === 'heavy_rain' || cond === 'storm' || cond === 'snow') {
        return { state: 'watching', label: cond === 'snow' ? '窗前看雪' : '听雨数水珠' };
      }
      if (h >= 20 || h < 5.8) {
        return { state: 'nightwatch', label: '深夜守月' };
      }
      if (h >= 11.5 && h < 16.5) {
        return { state: 'sleeping', label: '午后打盹' };
      }
      if (h >= 16.5 && h < 20) {
        return { state: 'watching', label: '遥望暮色' };
      }
      return { state: 'lounging', label: '清晨晒太阳' };
    }

    function handleTap(nx, ny) {
      // Cat occupies center windowsill zone
      if (nx >= 0.24 && nx <= 0.76 && ny >= 0.44 && ny <= 0.85) {
        petTimer = 4.6;
        for (let i = 0; i < 7; i++) {
          purrParticles.push({
            x: 0.46 + (Math.random() - 0.5) * 0.16,
            y: 0.58 + (Math.random() - 0.5) * 0.08,
            vy: 0.06 + Math.random() * 0.05,
            age: 0,
            phase: Math.random() * 6.28
          });
        }
        if (window.LF.quotes) window.LF.quotes.nextQuote();
        return { consumed: true, message: COATS[coatKey].name + '：呼噜呼噜…' };
      }
      return { consumed: false };
    }

    function drawMoon(ctx, cx, cy, r, phase, color) {
      ctx.save();
      const g = ctx.createRadialGradient(cx, cy, r * 0.4, cx, cy, r * 3);
      g.addColorStop(0, 'rgba(250, 240, 204, 0.28)');
      g.addColorStop(1, 'rgba(250, 240, 204, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function drawSleepingCat(ctx, cx, sillY, scale, coat, t, isPetted) {
      const breath = Math.sin(t * 1.45) * 2.2 * scale;
      const earTwitch = Math.sin(t * 0.7) > 0.96 ? -0.12 : 0;

      ctx.save();
      ctx.translate(cx, sillY);

      // Soft woven linen mat under cat
      ctx.fillStyle = '#B89F82';
      ctx.beginPath();
      ctx.ellipse(0, 2 * scale, 96 * scale, 14 * scale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Curled loaf body
      ctx.fillStyle = coat.body;
      ctx.beginPath();
      ctx.ellipse(8 * scale, -26 * scale - breath * 0.4, 66 * scale, 34 * scale + breath * 0.5, 0, Math.PI, 0, false);
      ctx.quadraticCurveTo(74 * scale, 4 * scale, 0, 4 * scale);
      ctx.quadraticCurveTo(-62 * scale, 4 * scale, -58 * scale, -26 * scale);
      ctx.closePath();
      ctx.fill();

      // Tail curled snugly around front paws
      ctx.strokeStyle = coat.shade;
      ctx.lineWidth = 11 * scale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(62 * scale, -8 * scale);
      ctx.quadraticCurveTo(76 * scale, 6 * scale, 22 * scale, 4 * scale);
      ctx.quadraticCurveTo(-8 * scale, 2 * scale, -18 * scale + Math.sin(t * 1.8) * 3 * scale, -2 * scale);
      ctx.stroke();

      // Tucked sleepy head on left side
      const hx = -34 * scale;
      const hy = -28 * scale - breath * 0.2;
      ctx.fillStyle = coat.body;
      ctx.beginPath();
      ctx.ellipse(hx, hy, 28 * scale, 23 * scale, -0.08, 0, Math.PI * 2);
      ctx.fill();

      // Ears
      ctx.save();
      ctx.translate(hx, hy);
      ctx.fillStyle = coat.body;
      // Left ear
      ctx.beginPath();
      ctx.moveTo(-21 * scale, -10 * scale);
      ctx.lineTo(-26 * scale, -34 * scale);
      ctx.lineTo(-5 * scale, -20 * scale);
      ctx.closePath();
      ctx.fill();
      // Right ear (occasional sleepy twitch)
      ctx.save();
      ctx.rotate(earTwitch);
      ctx.beginPath();
      ctx.moveTo(4 * scale, -20 * scale);
      ctx.lineTo(19 * scale, -35 * scale);
      ctx.lineTo(22 * scale, -11 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Closed peaceful eyes (or blissful happy arcs when petted!)
      ctx.strokeStyle = coat === COATS.black ? '#D8D0C2' : '#2C241E';
      ctx.lineWidth = 2.2 * scale;
      ctx.lineCap = 'round';
      if (isPetted) {
        ctx.beginPath();
        ctx.arc(-10 * scale, 0, 5.5 * scale, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(8 * scale, 0, 5.5 * scale, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(-10 * scale, -1 * scale, 5.5 * scale, 0.2, Math.PI - 0.2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(8 * scale, -1 * scale, 5.5 * scale, 0.2, Math.PI - 0.2);
        ctx.stroke();
      }

      // Tiny pink/muted nose
      ctx.fillStyle = coat.earInner;
      ctx.beginPath();
      ctx.arc(-1 * scale, 5 * scale, 2.2 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Soft floating Zzz motes when sleeping & not petted
      if (!isPetted) {
        ctx.fillStyle = 'rgba(255, 248, 232, 0.55)';
        ctx.font = 'italic ' + Math.round(13 * scale) + 'px Georgia, serif';
        for (let z = 0; z < 2; z++) {
          const zp = ((t * 0.28 + z * 0.5) % 1);
          ctx.globalAlpha = Math.sin(zp * Math.PI) * 0.65;
          ctx.fillText('z', hx - 12 * scale - zp * 16 * scale, hy - 34 * scale - zp * 34 * scale);
        }
        ctx.globalAlpha = 1;
      }

      ctx.restore();
    }

    function drawSittingCat(ctx, cx, sillY, scale, coat, t, behavior, isPetted, lookX, lookY, isNight) {
      const sway = Math.sin(t * (isPetted ? 3.8 : 1.55));
      const blinkCycle = t % 5.2;
      const isBlinking = blinkCycle > 4.95 && blinkCycle < 5.12;
      const breath = Math.sin(t * 2.0) * 1.2 * scale;

      ctx.save();
      ctx.translate(cx, sillY);

      // Soft cushion
      ctx.fillStyle = isNight ? '#5C4B42' : '#B89F82';
      ctx.beginPath();
      ctx.ellipse(0, 2 * scale, 78 * scale, 12 * scale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Graceful animated S-curve tail behind / beside body
      ctx.strokeStyle = coat.body;
      ctx.lineWidth = 11.5 * scale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(32 * scale, -14 * scale);
      ctx.bezierCurveTo(
        68 * scale, -12 * scale,
        (78 + sway * 16) * scale, (-48 - (isPetted ? 18 : 0)) * scale,
        (60 + sway * 22) * scale, (-82 - (isPetted ? 20 : 0)) * scale
      );
      ctx.stroke();

      // Sculptural pear-shaped seated feline silhouette
      ctx.fillStyle = coat.body;
      ctx.beginPath();
      ctx.moveTo(-40 * scale, 0);
      ctx.quadraticCurveTo(-46 * scale, -56 * scale, -26 * scale, -96 * scale - breath);
      ctx.quadraticCurveTo(0, -108 * scale - breath, 26 * scale, -96 * scale - breath);
      ctx.quadraticCurveTo(46 * scale, -56 * scale, 40 * scale, 0);
      ctx.closePath();
      ctx.fill();

      // Soft chest patch (for ginger / cream coats)
      if (coat !== COATS.black) {
        ctx.fillStyle = coat.belly;
        ctx.beginPath();
        ctx.ellipse(0, -34 * scale, 20 * scale, 30 * scale, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Neat front paws together on cushion
      ctx.fillStyle = coat.shade;
      ctx.beginPath();
      ctx.ellipse(-11 * scale, -2 * scale, 10 * scale, 6 * scale, 0, 0, Math.PI * 2);
      ctx.ellipse(11 * scale, -2 * scale, 10 * scale, 6 * scale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Minimalist red collar + brass bell
      ctx.strokeStyle = coat.collar;
      ctx.lineWidth = 5 * scale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-22 * scale, -88 * scale - breath);
      ctx.quadraticCurveTo(0, -80 * scale - breath, 22 * scale, -88 * scale - breath);
      ctx.stroke();

      ctx.fillStyle = coat.bell;
      ctx.beginPath();
      ctx.arc(0, -82 * scale - breath, 4.5 * scale, 0, Math.PI * 2);
      ctx.fill();

      // Head with gentle head tilt when watching rain or being petted
      const headTilt = isPetted ? Math.sin(t * 4) * 0.08 : behavior.state === 'watching' ? Math.sin(t * 0.8) * 0.06 : 0;
      ctx.save();
      ctx.translate(0, -114 * scale - breath);
      ctx.rotate(headTilt);

      // Left & Right pointed ears
      ctx.fillStyle = coat.body;
      ctx.beginPath();
      ctx.moveTo(-26 * scale, -8 * scale);
      ctx.lineTo(-32 * scale, -44 * scale);
      ctx.lineTo(-6 * scale, -24 * scale);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(26 * scale, -8 * scale);
      ctx.lineTo(32 * scale, -44 * scale);
      ctx.lineTo(6 * scale, -24 * scale);
      ctx.closePath();
      ctx.fill();

      // Inner ear warm tone
      ctx.fillStyle = coat.earInner;
      ctx.beginPath();
      ctx.moveTo(-22 * scale, -14 * scale);
      ctx.lineTo(-27 * scale, -35 * scale);
      ctx.lineTo(-11 * scale, -22 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(22 * scale, -14 * scale);
      ctx.lineTo(27 * scale, -35 * scale);
      ctx.lineTo(11 * scale, -22 * scale);
      ctx.closePath();
      ctx.fill();

      // Round feline head
      ctx.fillStyle = coat.body;
      ctx.beginPath();
      ctx.ellipse(0, 0, 31 * scale, 26 * scale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Expressive eyes (happy ^ ^ when petted, blinking, or luminous tracking pupils!)
      if (isPetted) {
        ctx.strokeStyle = coat === COATS.black ? '#F6D67E' : '#2C231C';
        ctx.lineWidth = 2.6 * scale;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(-11 * scale, 1 * scale, 6 * scale, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(11 * scale, 1 * scale, 6 * scale, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();
      } else if (isBlinking) {
        ctx.strokeStyle = coat === COATS.black ? '#E8C568' : '#2C231C';
        ctx.lineWidth = 2 * scale;
        ctx.beginPath();
        ctx.moveTo(-17 * scale, 0);
        ctx.lineTo(-5 * scale, 0);
        ctx.moveTo(5 * scale, 0);
        ctx.lineTo(17 * scale, 0);
        ctx.stroke();
      } else {
        // Luminous irises (subtle glow at night!)
        if (isNight) {
          ctx.shadowColor = coat.eye;
          ctx.shadowBlur = 10 * scale;
        }
        ctx.fillStyle = coat.eye;
        ctx.beginPath();
        ctx.ellipse(-11.5 * scale, -1 * scale, 6.2 * scale, 7.2 * scale, 0, 0, Math.PI * 2);
        ctx.ellipse(11.5 * scale, -1 * scale, 6.2 * scale, 7.2 * scale, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Pupils tracking raindrops or looking softly ahead
        const px = lookX * 2.2 * scale;
        const py = lookY * 2.0 * scale;
        const pupilW = isNight ? 3.4 * scale : 2.1 * scale;
        ctx.fillStyle = '#0D0E12';
        ctx.beginPath();
        ctx.ellipse(-11.5 * scale + px, -1 * scale + py, pupilW, 5.2 * scale, 0, 0, Math.PI * 2);
        ctx.ellipse(11.5 * scale + px, -1 * scale + py, pupilW, 5.2 * scale, 0, 0, Math.PI * 2);
        ctx.fill();

        // Crisp catchlight sparkle
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(-13 * scale + px * 0.4, -3.5 * scale + py * 0.4, 1.5 * scale, 0, Math.PI * 2);
        ctx.arc(10 * scale + px * 0.4, -3.5 * scale + py * 0.4, 1.5 * scale, 0, Math.PI * 2);
        ctx.fill();
      }

      // Tiny nose & delicate whiskers
      ctx.fillStyle = coat.earInner;
      ctx.beginPath();
      ctx.moveTo(-2.5 * scale, 7 * scale);
      ctx.lineTo(2.5 * scale, 7 * scale);
      ctx.lineTo(0, 10 * scale);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = coat === COATS.black ? 'rgba(235, 230, 220, 0.34)' : 'rgba(60, 50, 40, 0.35)';
      ctx.lineWidth = 1 * scale;
      for (let side = -1; side <= 1; side += 2) {
        ctx.beginPath();
        ctx.moveTo(side * 14 * scale, 8 * scale);
        ctx.lineTo(side * 36 * scale, 5 * scale);
        ctx.moveTo(side * 14 * scale, 11 * scale);
        ctx.lineTo(side * 35 * scale, 12 * scale);
        ctx.stroke();
      }
      ctx.restore();
      ctx.restore();
    }

    function render(ctx, w, h, t, env) {
      const dt = lastT ? Math.min(0.05, t - lastT) : 0.016;
      lastT = t;
      if (petTimer > 0) petTimer = Math.max(0, petTimer - dt);

      const weather = env.weather;
      const almanac = env.almanac;
      const cond = weather.condition;
      const isNight = weather.hour >= 19.2 || weather.hour < 5.8;
      const isDusk = weather.hour >= 16.5 && weather.hour < 19.2;
      const isDawn = weather.hour >= 5.8 && weather.hour < 8.5;
      const isRaining = cond === 'rain' || cond === 'heavy_rain' || cond === 'storm';
      const isSnowing = cond === 'snow';
      const coat = COATS[coatKey];
      const behavior = getCatBehavior(weather);
      const isPetted = petTimer > 0;

      // 1. Cozy Indoor Room Wall Backdrop
      ctx.fillStyle = isNight ? '#19181D' : isDusk ? '#3A2E33' : '#DED6C8';
      ctx.fillRect(0, 0, w, h);

      // 2. Centered Arched / Mullioned Japanese Window Aperture
      const winMarginX = w * 0.085;
      const winTop = h * 0.065;
      const winW = w - winMarginX * 2;
      const sillY = h * 0.785;
      const winH = sillY - winTop;

      ctx.save();
      ctx.beginPath();
      ctx.rect(winMarginX, winTop, winW, winH);
      ctx.clip();

      // Sky outside window
      const sky = ctx.createLinearGradient(0, winTop, 0, sillY);
      if (isNight) {
        sky.addColorStop(0, '#0D1426');
        sky.addColorStop(0.65, '#1D2C4D');
        sky.addColorStop(1, '#2D3E63');
      } else if (isDusk) {
        sky.addColorStop(0, '#49476E');
        sky.addColorStop(0.5, '#C47775');
        sky.addColorStop(1, '#F2BE8D');
      } else if (isDawn) {
        sky.addColorStop(0, '#728EB0');
        sky.addColorStop(0.55, '#DFB5A4');
        sky.addColorStop(1, '#F7DFC4');
      } else if (isRaining || cond === 'fog') {
        sky.addColorStop(0, '#7A8C9B');
        sky.addColorStop(1, '#BAC6CE');
      } else {
        sky.addColorStop(0, '#5A9BD1');
        sky.addColorStop(0.6, '#A3CEEA');
        sky.addColorStop(1, '#E6EFF2');
      }
      ctx.fillStyle = sky;
      ctx.fillRect(winMarginX, winTop, winW, winH);

      // Stars & real lunar-phase moon at night
      if (isNight && cond !== 'storm') {
        for (let i = 0; i < stars.length; i++) {
          const s = stars[i];
          const tw = 0.35 + 0.65 * Math.sin(t * 1.7 + s.phase);
          ctx.fillStyle = 'rgba(255, 248, 224, ' + tw + ')';
          ctx.beginPath();
          ctx.arc(winMarginX + s.x * winW, winTop + s.y * winH, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
        drawMoon(ctx, winMarginX + winW * 0.76, winTop + winH * 0.22, Math.min(winW, winH) * 0.068, almanac.moon.phase, '#F5ECD2');
      }

      // Distant serene neighborhood rooflines & swaying tree branch outside
      ctx.fillStyle = isNight ? '#11192B' : isDusk ? '#4A3954' : '#6A8396';
      ctx.beginPath();
      ctx.moveTo(winMarginX, sillY);
      ctx.lineTo(winMarginX, sillY - winH * 0.17);
      ctx.lineTo(winMarginX + winW * 0.16, sillY - winH * 0.23);
      ctx.lineTo(winMarginX + winW * 0.32, sillY - winH * 0.16);
      ctx.lineTo(winMarginX + winW * 0.52, sillY - winH * 0.20);
      ctx.lineTo(winMarginX + winW * 0.74, sillY - winH * 0.26);
      ctx.lineTo(winMarginX + winW * 0.90, sillY - winH * 0.18);
      ctx.lineTo(winMarginX + winW, sillY - winH * 0.21);
      ctx.lineTo(winMarginX + winW, sillY);
      ctx.closePath();
      ctx.fill();

      // Tiny warm distant neighbor lights at dusk/night
      if (isNight || isDusk) {
        ctx.fillStyle = '#F7CA74';
        const lights = [[0.14, 0.11], [0.22, 0.09], [0.71, 0.15], [0.78, 0.12], [0.85, 0.08]];
        for (let i = 0; i < lights.length; i++) {
          ctx.globalAlpha = 0.72 + 0.28 * Math.sin(t * 0.9 + i);
          ctx.fillRect(winMarginX + lights[i][0] * winW, sillY - lights[i][1] * winH, 5, 7);
        }
        ctx.globalAlpha = 1;
      }

      // Slanted warm sunbeams on sunny day/dawn
      if (!isNight && !isRaining && !isSnowing && cond !== 'fog') {
        ctx.save();
        const beamGrad = ctx.createLinearGradient(winMarginX, winTop, winMarginX + winW * 0.75, sillY);
        beamGrad.addColorStop(0, 'rgba(255, 246, 214, 0.24)');
        beamGrad.addColorStop(1, 'rgba(255, 246, 214, 0.02)');
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(winMarginX + winW * 0.05, winTop);
        ctx.lineTo(winMarginX + winW * 0.48, winTop);
        ctx.lineTo(winMarginX + winW * 0.85, sillY);
        ctx.lineTo(winMarginX + winW * 0.28, sillY);
        ctx.closePath();
        ctx.fill();

        // Lazy sunlit dust motes
        for (let i = 0; i < dustMotes.length; i++) {
          const dm = dustMotes[i];
          const mx = winMarginX + (dm.x + Math.sin(t * 0.4 + dm.phase) * 0.02) * winW;
          const my = winTop + (dm.y + Math.cos(t * 0.35 + dm.phase) * 0.02) * winH;
          ctx.fillStyle = 'rgba(255, 250, 228, ' + (0.2 + 0.35 * Math.abs(Math.sin(t + dm.phase))) + ')';
          ctx.beginPath();
          ctx.arc(mx, my, dm.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Outdoor rain + glass droplets scaled continuously to real mm/h intensity
      let trackX = Math.sin(t * 0.6) * 0.4;
      let trackY = Math.cos(t * 0.45) * 0.2;
      const pInt = typeof weather.precipIntensity === 'number' && weather.precipIntensity > 0 ? weather.precipIntensity : 0.6;

      if (isRaining) {
        const rCount = Math.max(14, Math.min(rainDrops.length, Math.round(rainDrops.length * pInt)));
        ctx.strokeStyle = isNight ? 'rgba(198, 222, 246, 0.36)' : 'rgba(230, 240, 250, 0.48)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        for (let i = 0; i < rCount; i++) {
          const r = rainDrops[i];
          r.y += r.speed * dt * (1.0 + pInt * 0.5);
          r.x -= r.speed * dt * 0.18;
          if (r.y > 1) { r.y = 0; r.x = Math.random() * 1.15; }
          ctx.moveTo(winMarginX + r.x * winW, winTop + r.y * winH);
          ctx.lineTo(winMarginX + r.x * winW - 5, winTop + r.y * winH + r.len * winH);
        }
        ctx.stroke();

        // Sliding windowpane raindrops
        const gCount = Math.max(4, Math.min(glassDrops.length, Math.round(glassDrops.length * pInt)));
        for (let i = 0; i < gCount; i++) {
          const gd = glassDrops[i];
          gd.y += gd.speed * dt;
          if (gd.y > 0.94) { gd.y = 0.05; gd.x = 0.14 + Math.random() * 0.72; }
          const gx = winMarginX + gd.x * winW;
          const gy = winTop + gd.y * winH;
          ctx.fillStyle = 'rgba(225, 240, 255, 0.45)';
          ctx.beginPath();
          ctx.ellipse(gx, gy, gd.r * 0.7, gd.r * 1.1, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
          ctx.beginPath();
          ctx.arc(gx - gd.r * 0.2, gy - gd.r * 0.3, gd.r * 0.25, 0, Math.PI * 2);
          ctx.fill();
        }
        trackX = (glassDrops[0].x - 0.5) * 2.2;
        trackY = (glassDrops[0].y - 0.55) * 2.0;
      } else if (isSnowing) {
        const sCount = Math.max(16, Math.min(snowFlakes.length, Math.round(snowFlakes.length * Math.max(0.35, pInt))));
        ctx.fillStyle = 'rgba(255, 255, 255, 0.86)';
        for (let i = 0; i < sCount; i++) {
          const sf = snowFlakes[i];
          sf.y += sf.speed * dt;
          sf.x += Math.sin(t * 0.9 + sf.phase) * 0.016 * dt;
          if (sf.y > 1) { sf.y = 0; sf.x = Math.random(); }
          ctx.beginPath();
          ctx.arc(winMarginX + sf.x * winW, winTop + sf.y * winH, sf.r, 0, Math.PI * 2);
          ctx.fill();
        }
        trackX = Math.sin(t * 1.1) * 0.85;
        trackY = -0.35 + Math.cos(t * 0.8) * 0.45;
      }

      // Fine Japanese wooden lattice mullions behind cat
      ctx.strokeStyle = isNight ? '#2B2320' : '#6B5240';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(winMarginX + winW * 0.5, winTop);
      ctx.lineTo(winMarginX + winW * 0.5, sillY);
      ctx.moveTo(winMarginX, winTop + winH * 0.44);
      ctx.lineTo(winMarginX + winW, winTop + winH * 0.44);
      ctx.stroke();

      ctx.restore();

      // 3. Wooden Window Frame Border & Deep Cedar Windowsill
      const woodDark = isNight ? '#261E1B' : '#5E4636';
      const woodTop = isNight ? '#3B2F2A' : '#85654D';
      ctx.strokeStyle = woodDark;
      ctx.lineWidth = 10;
      ctx.strokeRect(winMarginX, winTop, winW, winH);

      // Windowsill ledge
      ctx.fillStyle = woodTop;
      ctx.fillRect(winMarginX - 18, sillY, winW + 36, 14);
      ctx.fillStyle = woodDark;
      ctx.fillRect(winMarginX - 14, sillY + 14, winW + 28, h - sillY - 14);

      // Small potted plant silhouette on left sill corner
      const plantX = winMarginX + winW * 0.14;
      const scale = Math.min(w, h) / 560;
      ctx.fillStyle = '#9C523E';
      ctx.beginPath();
      ctx.moveTo(plantX - 16 * scale, sillY);
      ctx.lineTo(plantX - 20 * scale, sillY - 26 * scale);
      ctx.lineTo(plantX + 20 * scale, sillY - 26 * scale);
      ctx.lineTo(plantX + 16 * scale, sillY);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = isNight ? '#254231' : '#447855';
      for (let lf = -2; lf <= 2; lf++) {
        ctx.save();
        ctx.translate(plantX, sillY - 26 * scale);
        ctx.rotate(lf * 0.28 + Math.sin(t * 1.1 + lf) * 0.04);
        ctx.beginPath();
        ctx.ellipse(0, -18 * scale, 6 * scale, 18 * scale, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 4. The Living Cat on the Windowsill!
      const catX = w * 0.52;
      if (behavior.state === 'sleeping') {
        drawSleepingCat(ctx, catX, sillY + 2, scale, coat, t, isPetted);
      } else {
        drawSittingCat(ctx, catX, sillY + 2, scale, coat, t, behavior, isPetted, trackX, trackY, isNight);
      }

      // Floating warm purr sparkles when petted!
      if (purrParticles.length > 0) {
        ctx.save();
        for (let i = purrParticles.length - 1; i >= 0; i--) {
          const p = purrParticles[i];
          p.age += dt;
          p.y -= p.vy * dt;
          if (p.age > 2.2) {
            purrParticles.splice(i, 1);
            continue;
          }
          const alpha = Math.sin((p.age / 2.2) * Math.PI) * 0.9;
          const px = (p.x + Math.sin(t * 3 + p.phase) * 0.015) * w;
          const py = p.y * h;
          ctx.fillStyle = 'rgba(245, 206, 126, ' + alpha + ')';
          ctx.beginPath();
          ctx.arc(px, py, 3.2 * scale, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 5. Cat Diary Quote tucked cleanly onto the deep wooden sill below
      const quote = window.LF.quotes
        ? window.LF.quotes.getQuote({
            workId: 'cat',
            condition: cond,
            hour: weather.hour,
            dateKey: almanac.dateKey,
            almanacVerse: almanac.verse
          })
        : { text: '世界很大，但今天的太阳刚好够烤暖我的肚皮。', source: '窗边猫日记' };

      const minD = Math.min(w, h);
      const qSize = Math.max(13, Math.round(minD * 0.023));
      const subSize = Math.max(10, Math.round(minD * 0.0165));
      const textAreaTop = sillY + 26;
      const textAreaH = h - textAreaTop;
      const textCenterY = textAreaTop + textAreaH * 0.42;

      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(246, 238, 224, 0.90)';
      ctx.font = '400 ' + qSize + 'px "Songti SC", "STSong", Georgia, serif';

      const maxW = w * 0.84;
      if (ctx.measureText(quote.text).width <= maxW) {
        ctx.fillText(quote.text, w * 0.5, textCenterY);
      } else {
        const comma = quote.text.indexOf('，');
        const cut = comma > 3 && comma < quote.text.length - 3 ? comma + 1 : Math.floor(quote.text.length / 2);
        ctx.fillText(quote.text.slice(0, cut), w * 0.5, textCenterY - qSize * 0.58);
        ctx.fillText(quote.text.slice(cut), w * 0.5, textCenterY + qSize * 0.62);
      }

      ctx.fillStyle = 'rgba(218, 204, 186, 0.62)';
      ctx.font = '400 ' + subSize + 'px -apple-system, "PingFang SC", sans-serif';
      const statusHint = isPetted ? '呼噜呼噜中…' : behavior.label + ' · 轻触猫身可抚摸';
      ctx.fillText(coat.name + ' · ' + statusHint + ' · ' + quote.source, w * 0.5, h - Math.max(14, textAreaH * 0.16));
      ctx.restore();
    }

    return {
      id: 'cat',
      title: '窗边有猫',
      subtitle: '活体窗台猫 · 随作息变换且可轻触抚摸',
      getCoat: function () { return coatKey; },
      setCoat: function (k) {
        if (COATS[k]) {
          coatKey = k;
          try { localStorage.setItem(STORAGE_COAT_KEY, k); } catch (e) {}
        }
      },
      handleTap,
      render
    };
  }

  window.LF.createCatArt = createCatArt;
})();
