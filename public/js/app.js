(function () {
  const STORAGE_PREFS_KEY = 'lf_prefs_v1';

  function loadPrefs() {
    try {
      const raw = localStorage.getItem(STORAGE_PREFS_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return {};
  }

  function savePrefs(p) {
    try {
      localStorage.setItem(STORAGE_PREFS_KEY, JSON.stringify(p));
    } catch (e) {}
  }

  const saved = loadPrefs();
  const prefs = {
    workIndex: typeof saved.workIndex === 'number' ? saved.workIndex : 0,
    matMode: saved.matMode || 'auto',
    rotateMins: typeof saved.rotateMins === 'number' ? saved.rotateMins : 15,
    autoMusicSwitch: saved.autoMusicSwitch !== undefined ? saved.autoMusicSwitch : true,
    nightDim: saved.nightDim !== undefined ? saved.nightDim : true
  };

  // Initialize the 4 living artworks
  const works = [
    window.LF.createInkArt(),
    window.LF.createPixelArt(),
    window.LF.createMusicArt(),
    window.LF.createDailyArt()
  ];

  let activeIndex = Math.max(0, Math.min(works.length - 1, prefs.workIndex));
  let previousWorkBeforeMusic = activeIndex === 2 ? 0 : activeIndex;
  let autoSwitchedToMusic = false;
  let musicStopTimer = null;
  let lastRotateAt = Date.now();
  let drawerOpen = false;
  let fadeTimer = null;
  let toastTimer = null;

  // DOM elements
  const canvas = document.getElementById('artCanvas');
  const ctx = canvas.getContext('2d');
  const aperture = document.getElementById('aperture');
  const workTitleEl = document.getElementById('workTitle');
  const workSubtitleEl = document.getElementById('workSubtitle');
  const workDotsEl = document.getElementById('workDots');
  const placardMetaEl = document.getElementById('placardMeta');
  const placardTimeEl = document.getElementById('placardTime');
  const demoBadgeEl = document.getElementById('demoBadge');
  const nightVeilEl = document.getElementById('nightVeil');
  const toastEl = document.getElementById('toast');

  const drawer = document.getElementById('drawer');
  const drawerBackdrop = document.getElementById('drawerBackdrop');
  const btnCloseDrawer = document.getElementById('btnCloseDrawer');
  const artworkPills = document.getElementById('artworkPills');
  const demoPills = document.getElementById('demoPills');
  const matPills = document.getElementById('matPills');
  const weatherStatusLabel = document.getElementById('weatherStatusLabel');
  const musicStatusLabel = document.getElementById('musicStatusLabel');
  const btnAutoMusic = document.getElementById('btnAutoMusic');
  const btnMusicDemo = document.getElementById('btnMusicDemo');
  const btnMicToggle = document.getElementById('btnMicToggle');
  const btnCyclePalette = document.getElementById('btnCyclePalette');
  const btnRotate = document.getElementById('btnRotate');
  const btnNightDim = document.getElementById('btnNightDim');
  const currentCityLabel = document.getElementById('currentCityLabel');
  const cityPresetsEl = document.getElementById('cityPresets');
  const citySearchInput = document.getElementById('citySearchInput');
  const btnCitySearch = document.getElementById('btnCitySearch');
  const cityResultsEl = document.getElementById('cityResults');
  const lanHintEl = document.getElementById('lanHint');

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove('visible');
    }, 2200);
  }

  function resizeCanvas() {
    const rect = aperture.getBoundingClientRect();
    // Cap DPR at 2 for crisp Retina rendering without overloading iPad mini 4 A8 GPU
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(100, Math.round(rect.width * dpr));
    const h = Math.max(100, Math.round(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function resolveMatTheme(weather) {
    if (prefs.matMode !== 'auto') return prefs.matMode;
    if (works[activeIndex].id === 'music') return 'ink';
    if (weather.hour >= 19.2 || weather.hour < 6.0) return 'ink';
    return 'paper';
  }

  function updateUI() {
    const weather = window.LF.weather.getSnapshot();
    const now = new Date();
    const almanac = window.LF.almanac.getAlmanac(now, weather.condition, weather.hour);
    const work = works[activeIndex];
    const track = window.LF.audio.getTrackInfo();

    // Update mat theme
    document.body.setAttribute('data-mat', resolveMatTheme(weather));

    // Placard text
    workTitleEl.textContent = work.title;
    workSubtitleEl.textContent = work.subtitle;

    const dots = workDotsEl.querySelectorAll('.work-dot');
    for (let i = 0; i < dots.length; i++) {
      if (i === activeIndex) dots[i].classList.add('active');
      else dots[i].classList.remove('active');
    }

    // Placard metadata
    if (work.id === 'music' && track.playing) {
      placardMetaEl.textContent = track.title + (track.artist ? ' · ' + track.artist : '');
    } else {
      placardMetaEl.textContent =
        weather.cityName + ' · ' + weather.conditionCn + ' ' + weather.tempC + '° · ' + almanac.solarTerm.name;
    }

    // Time display (show simulated hour in demo mode so the scene and clock agree)
    const displayH = weather.isDemo ? Math.floor(weather.hour) : now.getHours();
    const displayM = weather.isDemo ? Math.round((weather.hour - Math.floor(weather.hour)) * 60) % 60 : now.getMinutes();
    placardTimeEl.textContent = String(displayH).padStart(2, '0') + ':' + String(displayM).padStart(2, '0');

    if (weather.isDemo) {
      demoBadgeEl.textContent = weather.demoLabel;
      demoBadgeEl.classList.add('visible');
    } else {
      demoBadgeEl.classList.remove('visible');
    }

    // Night eye-comfort dimming between 23:00 and 06:15 (only in real live mode)
    const realHour = now.getHours() + now.getMinutes() / 60;
    const shouldDim = prefs.nightDim && !weather.isDemo && (realHour >= 23.0 || realHour < 6.25);
    nightVeilEl.style.opacity = shouldDim ? '0.36' : '0';

    // Sync drawer buttons
    const wBtns = artworkPills.querySelectorAll('.pill');
    for (let i = 0; i < wBtns.length; i++) {
      if (Number(wBtns[i].getAttribute('data-work')) === activeIndex) wBtns[i].classList.add('active');
      else wBtns[i].classList.remove('active');
    }

    const dBtns = demoPills.querySelectorAll('.pill');
    for (let i = 0; i < dBtns.length; i++) {
      if (dBtns[i].getAttribute('data-demo') === weather.demoKey) dBtns[i].classList.add('active');
      else dBtns[i].classList.remove('active');
    }

    const mBtns = matPills.querySelectorAll('.pill');
    for (let i = 0; i < mBtns.length; i++) {
      if (mBtns[i].getAttribute('data-mat') === prefs.matMode) mBtns[i].classList.add('active');
      else mBtns[i].classList.remove('active');
    }

    weatherStatusLabel.textContent = weather.isDemo
      ? '预览模式：' + weather.demoLabel
      : weather.isLiveData
      ? '已同步 Open-Meteo 实时天气'
      : '使用本地缓存天象（离线可用）';

    currentCityLabel.textContent = weather.cityName;

    // Music drawer labels
    const micErr = window.LF.audio.getMicError();
    if (micErr) {
      musicStatusLabel.textContent = micErr;
    } else if (track.mode === 'mac') {
      musicStatusLabel.textContent = 'Mac 播放中：' + track.title;
    } else if (track.mode === 'mic') {
      musicStatusLabel.textContent = 'iPad 麦克风实时拾音中';
    } else if (track.mode === 'demo') {
      musicStatusLabel.textContent = '试听律动演示中';
    } else if (track.macConnected) {
      musicStatusLabel.textContent = '已连接 Mac · 等待音乐播放';
    } else {
      musicStatusLabel.textContent = '独立运行模式';
    }

    btnAutoMusic.textContent = '听歌自动切音浪：' + (prefs.autoMusicSwitch ? '开' : '关');
    btnAutoMusic.classList.toggle('active', prefs.autoMusicSwitch);
    btnMusicDemo.classList.toggle('accent-active', track.mode === 'demo');
    btnMicToggle.textContent = track.micActive ? '关闭环境拾音' : '开启环境拾音';
    btnMicToggle.classList.toggle('accent-active', track.micActive);

    btnRotate.textContent =
      prefs.rotateMins === 0 ? '自动轮展：关' : '自动轮展：每' + prefs.rotateMins + '分钟';
    btnRotate.classList.toggle('active', prefs.rotateMins > 0);

    btnNightDim.textContent = '深夜微光护眼：' + (prefs.nightDim ? '开' : '关');
    btnNightDim.classList.toggle('active', prefs.nightDim);
  }

  function switchWork(nextIdx, options) {
    const opts = options || {};
    const target = ((nextIdx % works.length) + works.length) % works.length;
    if (target === activeIndex && !opts.force) return;

    if (!opts.fromMusicAuto) {
      autoSwitchedToMusic = false;
      if (target !== 2) previousWorkBeforeMusic = target;
    }

    canvas.classList.add('is-fading');
    if (fadeTimer) clearTimeout(fadeTimer);
    fadeTimer = setTimeout(function () {
      activeIndex = target;
      prefs.workIndex = activeIndex;
      savePrefs(prefs);
      lastRotateAt = Date.now();
      updateUI();
      canvas.classList.remove('is-fading');
      if (!opts.silent) {
        showToast(works[activeIndex].title + ' · ' + works[activeIndex].subtitle.split('·')[0].trim());
      }
    }, 240);
  }

  function setDrawerOpen(open) {
    drawerOpen = Boolean(open);
    drawer.classList.toggle('open', drawerOpen);
    drawerBackdrop.classList.toggle('open', drawerOpen);
    if (drawerOpen) updateUI();
  }

  // Handle Mac music auto-switching
  window.LF.audio.onChange(function (track) {
    updateUI();
    if (!prefs.autoMusicSwitch) return;

    if (track.mode === 'mac' && track.playing) {
      if (musicStopTimer) {
        clearTimeout(musicStopTimer);
        musicStopTimer = null;
      }
      if (activeIndex !== 2) {
        previousWorkBeforeMusic = activeIndex;
        autoSwitchedToMusic = true;
        switchWork(2, { fromMusicAuto: true, silent: false });
      }
    } else if (autoSwitchedToMusic && !track.playing && activeIndex === 2) {
      if (musicStopTimer) clearTimeout(musicStopTimer);
      musicStopTimer = setTimeout(function () {
        if (!window.LF.audio.getTrackInfo().playing && autoSwitchedToMusic) {
          autoSwitchedToMusic = false;
          switchWork(previousWorkBeforeMusic, { fromMusicAuto: true, silent: true });
        }
      }, 15000);
    }
  });

  window.LF.weather.onChange(function () {
    updateUI();
  });

  // Render city preset pills
  function renderCityPresets() {
    const presets = window.LF.weather.PRESET_CITIES;
    const current = window.LF.weather.getSnapshot().cityName;
    cityPresetsEl.innerHTML = '';
    for (let i = 0; i < presets.length; i++) {
      const c = presets[i];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pill' + (c.name === current ? ' active' : '');
      btn.textContent = c.name;
      btn.addEventListener('click', function () {
        window.LF.weather.setCity(c);
        renderCityPresets();
        showToast('已切换城市：' + c.name);
      });
      cityPresetsEl.appendChild(btn);
    }
  }

  // Drawer interactions
  btnCloseDrawer.addEventListener('click', function () { setDrawerOpen(false); });
  drawerBackdrop.addEventListener('click', function () { setDrawerOpen(false); });

  artworkPills.addEventListener('click', function (e) {
    const btn = e.target.closest('[data-work]');
    if (!btn) return;
    switchWork(Number(btn.getAttribute('data-work')));
  });

  demoPills.addEventListener('click', function (e) {
    const btn = e.target.closest('[data-demo]');
    if (!btn) return;
    const key = btn.getAttribute('data-demo');
    window.LF.weather.setDemoScene(key);
    showToast(key === 'live' ? '已恢复实时天象' : '预览气象：' + btn.textContent);
  });

  matPills.addEventListener('click', function (e) {
    const btn = e.target.closest('[data-mat]');
    if (!btn) return;
    prefs.matMode = btn.getAttribute('data-mat');
    savePrefs(prefs);
    updateUI();
  });

  btnAutoMusic.addEventListener('click', function () {
    prefs.autoMusicSwitch = !prefs.autoMusicSwitch;
    savePrefs(prefs);
    updateUI();
  });

  btnMusicDemo.addEventListener('click', function () {
    const cur = window.LF.audio.getTrackInfo().mode === 'demo';
    window.LF.audio.setDemoPlaying(!cur);
    if (!cur && activeIndex !== 2) {
      switchWork(2);
    }
  });

  btnMicToggle.addEventListener('click', function () {
    window.LF.audio.toggleMic().then(function (ok) {
      if (ok && activeIndex !== 2) switchWork(2);
      updateUI();
    });
  });

  btnCyclePalette.addEventListener('click', function () {
    window.LF.audio.cyclePalette();
    if (activeIndex !== 2) switchWork(2);
    showToast('矿彩色盘：' + window.LF.audio.getTrackInfo().palette.name);
  });

  const ROTATE_STEPS = [0, 5, 15, 30];
  btnRotate.addEventListener('click', function () {
    const idx = ROTATE_STEPS.indexOf(prefs.rotateMins);
    prefs.rotateMins = ROTATE_STEPS[(idx + 1) % ROTATE_STEPS.length];
    savePrefs(prefs);
    lastRotateAt = Date.now();
    updateUI();
  });

  btnNightDim.addEventListener('click', function () {
    prefs.nightDim = !prefs.nightDim;
    savePrefs(prefs);
    updateUI();
  });

  async function doCitySearch() {
    const q = citySearchInput.value.trim();
    if (!q) return;
    cityResultsEl.innerHTML = '<div style="font-size:12px;color:var(--mat-sub)">正在搜索…</div>';
    const list = await window.LF.weather.searchCity(q);
    cityResultsEl.innerHTML = '';
    if (!list.length) {
      cityResultsEl.innerHTML = '<div style="font-size:12px;color:var(--mat-sub)">未找到匹配城市，请检查网络或换个关键词</div>';
      return;
    }
    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'city-result-btn';
      b.textContent = item.display;
      b.addEventListener('click', function () {
        window.LF.weather.setCity(item);
        cityResultsEl.innerHTML = '';
        citySearchInput.value = '';
        renderCityPresets();
        showToast('已切换城市：' + item.name);
      });
      cityResultsEl.appendChild(b);
    }
  }

  btnCitySearch.addEventListener('click', doCitySearch);
  citySearchInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') doCitySearch();
  });

  // Touch swipe & tap gestures on main frame
  let touchStartX = 0;
  let touchStartY = 0;
  let touchStartTime = 0;
  const frameShell = document.getElementById('frameShell');

  frameShell.addEventListener('touchstart', function (e) {
    if (drawerOpen) return;
    if (e.touches.length !== 1) return;
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
    touchStartTime = Date.now();
  }, { passive: true });

  frameShell.addEventListener('touchend', function (e) {
    if (drawerOpen) return;
    if (e.changedTouches.length !== 1) return;
    const dx = e.changedTouches[0].clientX - touchStartX;
    const dy = e.changedTouches[0].clientY - touchStartY;
    const dt = Date.now() - touchStartTime;

    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4 && dt < 700) {
      switchWork(dx < 0 ? activeIndex + 1 : activeIndex - 1);
    } else if (Math.abs(dx) < 12 && Math.abs(dy) < 12 && dt < 350) {
      setDrawerOpen(true);
    }
  }, { passive: true });

  // Desktop click & keyboard navigation
  frameShell.addEventListener('click', function (e) {
    // Ignore touch-synthesized click right after touchend
    if (Date.now() - touchStartTime < 450) return;
    setDrawerOpen(!drawerOpen);
  });

  window.addEventListener('keydown', function (e) {
    if (document.activeElement === citySearchInput) return;
    if (e.key === 'ArrowRight') switchWork(activeIndex + 1);
    else if (e.key === 'ArrowLeft') switchWork(activeIndex - 1);
    else if (e.key === 'Escape') setDrawerOpen(false);
    else if (e.key === ' ' || e.key === 'm' || e.key === 'M') {
      e.preventDefault();
      setDrawerOpen(!drawerOpen);
    } else if (e.key >= '1' && e.key <= '4') {
      switchWork(Number(e.key) - 1);
    }
  });

  // Subtle anti-burn-in pixel shift (±2px every 5 minutes)
  let driftStep = 0;
  setInterval(function () {
    driftStep = (driftStep + 1) % 4;
    const offsets = [[0, 0], [1.5, 0], [1.5, 1.5], [0, 1.5]];
    const o = offsets[driftStep];
    aperture.style.transform = 'translate3d(' + o[0] + 'px, ' + o[1] + 'px, 0)';
  }, 5 * 60 * 1000);

  // Clock refresh & auto-rotate check every 15 seconds
  setInterval(function () {
    updateUI();
    if (prefs.rotateMins > 0 && !autoSwitchedToMusic && !drawerOpen) {
      const elapsed = Date.now() - lastRotateAt;
      if (elapsed >= prefs.rotateMins * 60 * 1000) {
        // Rotate among the 3 scenic/daily works (skip music unless playing)
        const scenicOrder = [0, 1, 3];
        const pos = scenicOrder.indexOf(activeIndex);
        const nextWork = scenicOrder[(pos + 1) % scenicOrder.length];
        switchWork(nextWork, { silent: true });
      }
    }
  }, 15000);

  // Fetch local Mac LAN hint if served from Mac companion server (skip on static GitHub Pages)
  const isStaticPages = window.location && /\.github\.io$/i.test(window.location.hostname);
  if (isStaticPages) {
    lanHintEl.innerHTML =
      '当前运行在 <b>HTTPS 独立云端版</b>：点 Safari 分享 → <b>添加到主屏幕</b> 即可全屏离线常亮，并可直接开启「环境拾音」让《浮世音浪》随房间音乐起舞。';
  } else {
    fetch('./api/info')
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (info) {
        if (info && info.addresses && info.addresses.length > 0) {
          const urls = info.addresses.map(function (a) { return '<code>' + a.url + '</code>'; }).join(' 或 ');
          lanHintEl.innerHTML =
            'iPad mini 4 同 Wi-Fi 下用 Safari 打开 ' + urls +
            ' → 点分享按钮 → <b>添加到主屏幕</b>，即可全屏无边框独立运行（断连电脑后依然可运行）。';
        }
      })
      .catch(function () {});
  }

  // Register Service Worker for standalone offline PWA capability
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function () {});
    });
  }

  // Main animation loop (throttled cleanly to 30fps on older mobile GPUs if needed, 60fps on desktop)
  let startTs = 0;
  function frameLoop(ts) {
    if (!startTs) startTs = ts;
    const t = (ts - startTs) / 1000;

    const rect = aperture.getBoundingClientRect();
    const w = rect.width;
    const h = rect.height;

    if (w > 10 && h > 10) {
      const weather = window.LF.weather.getSnapshot();
      const now = new Date();
      const almanac = window.LF.almanac.getAlmanac(now, weather.condition, weather.hour);
      const audioFrame = window.LF.audio.sampleFrame(t);
      const trackInfo = window.LF.audio.getTrackInfo();

      works[activeIndex].render(ctx, w, h, t, {
        weather,
        almanac,
        audioFrame,
        trackInfo
      });
    }

    requestAnimationFrame(frameLoop);
  }

  // Boot everything
  window.addEventListener('resize', resizeCanvas);
  window.addEventListener('orientationchange', function () {
    setTimeout(resizeCanvas, 150);
  });

  renderCityPresets();
  resizeCanvas();
  window.LF.weather.start();
  window.LF.audio.start();
  updateUI();
  requestAnimationFrame(frameLoop);
})();
