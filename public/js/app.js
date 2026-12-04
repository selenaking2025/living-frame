(function () {
  const STORAGE_PREFS_KEY = 'lf_prefs_v2';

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

  // Initialize the 6 living exhibits
  const works = [
    window.LF.createInkArt(),
    window.LF.createPixelArt(),
    window.LF.createMasterpieceArt(),
    window.LF.createCatArt(),
    window.LF.createMusicArt(),
    window.LF.createDailyArt()
  ];

  const MUSIC_INDEX = 4;

  let activeIndex = Math.max(0, Math.min(works.length - 1, prefs.workIndex));
  let previousWorkBeforeMusic = activeIndex === MUSIC_INDEX ? 0 : activeIndex;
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
  const subStyleSection = document.getElementById('subStyleSection');
  const subStyleLabel = document.getElementById('subStyleLabel');
  const subStyleHint = document.getElementById('subStyleHint');
  const subStylePills = document.getElementById('subStylePills');
  const quoteChannelPills = document.getElementById('quoteChannelPills');
  const btnNextQuote = document.getElementById('btnNextQuote');
  const customQuoteInput = document.getElementById('customQuoteInput');
  const btnAddCustomQuote = document.getElementById('btnAddCustomQuote');
  const demoPills = document.getElementById('demoPills');
  const forecastStripEl = document.getElementById('forecastStrip');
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
    const id = works[activeIndex].id;
    if (id === 'music') return 'ink';
    if (weather.hour >= 19.2 || weather.hour < 6.0) return 'ink';
    return 'paper';
  }

  function renderSubStyleControls() {
    const work = works[activeIndex];
    subStylePills.innerHTML = '';

    if (work.id === 'masterpiece') {
      subStyleSection.style.display = '';
      subStyleLabel.textContent = '名画呼吸 · 365 日高清馆藏与装裱';
      subStyleHint.textContent = '1686P 原画级像素 · 随昼夜晴雨实时光影调整';
      const cur = work.getStyle();
      const opts = [
        { k: 'daily365', label: '365日一画（实时光影）' },
        { k: 'weather365', label: '按实时天象换画' }
      ];
      for (let i = 0; i < opts.length; i++) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'pill' + (cur === opts[i].k ? ' active' : '');
        b.textContent = opts[i].label;
        b.addEventListener('click', function () {
          work.setStyle(opts[i].k);
          renderSubStyleControls();
          showToast('名画模式：' + opts[i].label);
        });
        subStylePills.appendChild(b);
      }

      const fitCur = work.getFit();
      const fitToggle = document.createElement('button');
      fitToggle.type = 'button';
      fitToggle.className = 'pill' + (fitCur === 'gallery' ? ' active' : '');
      fitToggle.textContent = fitCur === 'gallery' ? '画幅：完整原画装裱' : '画幅：满屏沉浸裁切';
      fitToggle.addEventListener('click', function () {
        const nextFit = work.getFit() === 'gallery' ? 'immersive' : 'gallery';
        work.setFit(nextFit);
        renderSubStyleControls();
        showToast(nextFit === 'gallery' ? '完整原画装裱（1:1 高清无裁切）' : '满屏沉浸模式（1686P 高分）');
      });
      subStylePills.appendChild(fitToggle);

      const prevBtn = document.createElement('button');
      prevBtn.type = 'button';
      prevBtn.className = 'pill';
      prevBtn.textContent = '上一幅';
      prevBtn.addEventListener('click', function () {
        work.stepDay(-1);
        renderSubStyleControls();
        showToast('已切换至上一幅馆藏');
      });
      subStylePills.appendChild(prevBtn);

      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'pill';
      nextBtn.textContent = '下一幅';
      nextBtn.addEventListener('click', function () {
        work.stepDay(1);
        renderSubStyleControls();
        showToast('已切换至下一幅馆藏');
      });
      subStylePills.appendChild(nextBtn);

      const randBtn = document.createElement('button');
      randBtn.type = 'button';
      randBtn.className = 'pill';
      randBtn.textContent = '随机漫游';
      randBtn.addEventListener('click', function () {
        work.randomDay();
        renderSubStyleControls();
        showToast('从 365 幅馆藏中随机抽取一幅');
      });
      subStylePills.appendChild(randBtn);

      if (work.getDayOffset() !== 0) {
        const todayBtn = document.createElement('button');
        todayBtn.type = 'button';
        todayBtn.className = 'pill accent-active';
        todayBtn.textContent = '回到今日';
        todayBtn.addEventListener('click', function () {
          work.resetToday();
          renderSubStyleControls();
          showToast('已回到今日专属馆藏');
        });
        subStylePills.appendChild(todayBtn);
      }
    } else if (work.id === 'cat') {
      subStyleSection.style.display = '';
      subStyleLabel.textContent = '窗边有猫 · 领养毛色';
      subStyleHint.textContent = '轻触画面里的小猫可以撸猫打呼噜';
      const cur = work.getCoat();
      const opts = [
        { k: 'black', label: '墨墨 · 黑猫' },
        { k: 'ginger', label: '橘子 · 暖橘猫' },
        { k: 'cream', label: '雪团 · 奶白猫' }
      ];
      for (let i = 0; i < opts.length; i++) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'pill' + (cur === opts[i].k ? ' active' : '');
        b.textContent = opts[i].label;
        b.addEventListener('click', function () {
          work.setCoat(opts[i].k);
          renderSubStyleControls();
          showToast('已领养：' + opts[i].label);
        });
        subStylePills.appendChild(b);
      }
    } else {
      subStyleSection.style.display = 'none';
    }
  }

  function renderQuoteChannels() {
    if (!window.LF.quotes) return;
    const channels = window.LF.quotes.CHANNELS;
    const activeCh = window.LF.quotes.getChannel();
    const customCount = window.LF.quotes.getCustomQuotes().length;
    quoteChannelPills.innerHTML = '';

    for (let i = 0; i < channels.length; i++) {
      const ch = channels[i];
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pill' + (ch.id === activeCh ? ' active' : '');
      b.textContent = ch.id === 'custom' && customCount > 0 ? ch.label + ' (' + customCount + ')' : ch.label;
      b.addEventListener('click', function () {
        if (ch.id === 'custom' && window.LF.quotes.getCustomQuotes().length === 0) {
          showToast('在下方输入一句私藏语录即可启用');
          customQuoteInput.focus();
          return;
        }
        window.LF.quotes.setChannel(ch.id);
        renderQuoteChannels();
        showToast('语录频道：' + ch.label);
      });
      quoteChannelPills.appendChild(b);
    }
  }

  function updateUI() {
    const weather = window.LF.weather.getSnapshot();
    const now = new Date();
    const almanac = window.LF.almanac.getAlmanac(now, weather.condition, weather.hour);
    const work = works[activeIndex];
    const track = window.LF.audio.getTrackInfo();

    document.body.setAttribute('data-mat', resolveMatTheme(weather));

    workTitleEl.textContent = work.title;
    workSubtitleEl.textContent = work.subtitle;

    const dots = workDotsEl.querySelectorAll('.work-dot');
    for (let i = 0; i < dots.length; i++) {
      if (i === activeIndex) dots[i].classList.add('active');
      else dots[i].classList.remove('active');
    }

    if (work.id === 'music' && track.playing) {
      placardMetaEl.textContent = track.title + (track.artist ? ' · ' + track.artist : '');
    } else {
      placardMetaEl.textContent =
        weather.cityName + ' · ' + weather.conditionCn + ' ' + weather.tempC + '° · ' + almanac.solarTerm.name;
    }

    const rawDispHour = typeof weather.displayHour === 'number' ? weather.displayHour : (now.getHours() + now.getMinutes() / 60);
    const displayH = Math.floor(rawDispHour) % 24;
    const displayM = Math.floor((rawDispHour - Math.floor(rawDispHour)) * 60) % 60;
    placardTimeEl.textContent = String(displayH).padStart(2, '0') + ':' + String(displayM).padStart(2, '0');

    if (weather.isDemo) {
      demoBadgeEl.textContent = weather.demoLabel;
      demoBadgeEl.classList.add('visible');
    } else {
      demoBadgeEl.classList.remove('visible');
    }

    const realHour = now.getHours() + now.getMinutes() / 60;
    const shouldDim = prefs.nightDim && !weather.isDemo && (realHour >= 23.0 || realHour < 6.25);
    nightVeilEl.style.opacity = shouldDim ? '0.36' : '0';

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

    renderSubStyleControls();
    renderQuoteChannels();
    renderForecastStrip(weather);

    weatherStatusLabel.textContent = weather.nextChangeSummary || (
      weather.isLiveData ? '已同步 Open-Meteo 实时天气' : '使用本地缓存天象（离线可用）'
    );

    currentCityLabel.textContent = weather.cityName;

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
      if (target !== MUSIC_INDEX) previousWorkBeforeMusic = target;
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

  // Handle interactive canvas tap (e.g., petting the cat on 《窗边有猫》)
  function tryHandleCanvasTap(clientX, clientY) {
    const work = works[activeIndex];
    if (!work || typeof work.handleTap !== 'function') return false;
    const rect = aperture.getBoundingClientRect();
    const nx = (clientX - rect.left) / rect.width;
    const ny = (clientY - rect.top) / rect.height;
    if (nx < 0 || nx > 1 || ny < 0 || ny > 1) return false;
    const res = work.handleTap(nx, ny);
    if (res && res.consumed) {
      if (res.message) showToast(res.message);
      return true;
    }
    return false;
  }

  // Mac music auto-switching
  window.LF.audio.onChange(function (track) {
    updateUI();
    if (!prefs.autoMusicSwitch) return;

    if (track.mode === 'mac' && track.playing) {
      if (musicStopTimer) {
        clearTimeout(musicStopTimer);
        musicStopTimer = null;
      }
      if (activeIndex !== MUSIC_INDEX) {
        previousWorkBeforeMusic = activeIndex;
        autoSwitchedToMusic = true;
        switchWork(MUSIC_INDEX, { fromMusicAuto: true, silent: false });
      }
    } else if (autoSwitchedToMusic && !track.playing && activeIndex === MUSIC_INDEX) {
      if (musicStopTimer) clearTimeout(musicStopTimer);
      musicStopTimer = setTimeout(function () {
        if (!window.LF.audio.getTrackInfo().playing && autoSwitchedToMusic) {
          autoSwitchedToMusic = false;
          switchWork(previousWorkBeforeMusic, { fromMusicAuto: true, silent: true });
        }
      }, 15000);
    }
  });

  window.LF.weather.onChange(function () { updateUI(); });
  if (window.LF.quotes) {
    window.LF.quotes.onChange(function () { renderQuoteChannels(); });
  }

  function renderForecastStrip(weather) {
    if (!forecastStripEl || !window.LF.weather.getUpcomingHours) return;
    const hours = window.LF.weather.getUpcomingHours(12);
    forecastStripEl.innerHTML = '';
    if (!hours.length) {
      forecastStripEl.style.display = 'none';
      return;
    }
    forecastStripEl.style.display = 'flex';

    for (let i = 0; i < hours.length; i++) {
      const slot = hours[i];
      const isSelected = weather.isForecastPreview
        ? weather.previewSlotIndex === slot.index
        : (!weather.isDemo && slot.isNow);
      const hasRain = slot.precipMm >= 0.1 || slot.condition === 'rain' || slot.condition === 'heavy_rain' || slot.condition === 'storm' || slot.condition === 'snow';

      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'forecast-chip' + (isSelected ? ' active' : '') + (hasRain ? ' has-rain' : '');

      const rainNote = slot.precipMm >= 0.1
        ? slot.precipMm.toFixed(1) + 'mm'
        : slot.precipProb >= 35
        ? slot.precipProb + '%'
        : '';

      chip.innerHTML =
        '<span class="fc-time">' + slot.label + '</span>' +
        '<span class="fc-cond">' + slot.conditionCn + '</span>' +
        '<span class="fc-temp">' + slot.tempC + '°</span>' +
        (rainNote ? '<span class="fc-rain">' + rainNote + '</span>' : '');

      chip.addEventListener('click', function () {
        if (slot.isNow) {
          window.LF.weather.setForecastSlot(null);
          showToast('已恢复实时气象进程');
        } else {
          window.LF.weather.setForecastSlot(slot.index);
          showToast('推演 ' + slot.label + '：' + slot.conditionCn + ' ' + slot.tempC + '°');
        }
      });
      forecastStripEl.appendChild(chip);
    }
  }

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

  btnNextQuote.addEventListener('click', function () {
    if (window.LF.quotes) {
      window.LF.quotes.nextQuote();
      showToast('已换一句新语录');
    }
  });

  function saveUserCustomQuote() {
    const raw = customQuoteInput.value.trim();
    if (!raw || !window.LF.quotes) return;
    let text = raw;
    let source = '私人札记';
    const dashIdx = raw.lastIndexOf('—');
    if (dashIdx > 2) {
      text = raw.slice(0, dashIdx).trim();
      source = raw.slice(dashIdx + 1).trim() || '私人札记';
    }
    if (window.LF.quotes.addCustomQuote(text, source)) {
      customQuoteInput.value = '';
      renderQuoteChannels();
      showToast('已存入私藏语录并立即展出');
    }
  }

  btnAddCustomQuote.addEventListener('click', saveUserCustomQuote);
  customQuoteInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') saveUserCustomQuote();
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
    if (!cur && activeIndex !== MUSIC_INDEX) {
      switchWork(MUSIC_INDEX);
    }
  });

  btnMicToggle.addEventListener('click', function () {
    window.LF.audio.toggleMic().then(function (ok) {
      if (ok && activeIndex !== MUSIC_INDEX) switchWork(MUSIC_INDEX);
      updateUI();
    });
  });

  btnCyclePalette.addEventListener('click', function () {
    window.LF.audio.cyclePalette();
    if (activeIndex !== MUSIC_INDEX) switchWork(MUSIC_INDEX);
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
    const endX = e.changedTouches[0].clientX;
    const endY = e.changedTouches[0].clientY;
    const dx = endX - touchStartX;
    const dy = endY - touchStartY;
    const dt = Date.now() - touchStartTime;

    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4 && dt < 700) {
      switchWork(dx < 0 ? activeIndex + 1 : activeIndex - 1);
    } else if (Math.abs(dx) < 12 && Math.abs(dy) < 12 && dt < 350) {
      if (!tryHandleCanvasTap(endX, endY)) {
        setDrawerOpen(true);
      }
    }
  }, { passive: true });

  // Desktop click & keyboard navigation
  frameShell.addEventListener('click', function (e) {
    if (Date.now() - touchStartTime < 450) return;
    if (!drawerOpen && tryHandleCanvasTap(e.clientX, e.clientY)) return;
    setDrawerOpen(!drawerOpen);
  });

  window.addEventListener('keydown', function (e) {
    if (document.activeElement === citySearchInput || document.activeElement === customQuoteInput) return;
    if (e.key === 'ArrowRight') switchWork(activeIndex + 1);
    else if (e.key === 'ArrowLeft') switchWork(activeIndex - 1);
    else if (e.key === 'Escape') setDrawerOpen(false);
    else if (e.key === ' ' || e.key === 'm' || e.key === 'M') {
      e.preventDefault();
      setDrawerOpen(!drawerOpen);
    } else if (e.key >= '1' && e.key <= String(works.length)) {
      switchWork(Number(e.key) - 1);
    }
  });

  // Subtle anti-burn-in pixel shift (±1.5px every 5 minutes)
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
        // Rotate among all non-music exhibits
        const scenicOrder = [0, 1, 2, 3, 5];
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
      '当前运行在 <b>HTTPS 独立云端版</b>：点 Safari 分享 → <b>添加到主屏幕</b> 即可全屏离线常亮，并可直接开启「环境拾音」。在《窗边有猫》里轻点小猫可抚摸互动。';
  } else {
    fetch('./api/info')
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (info) {
        if (info && info.addresses && info.addresses.length > 0) {
          const urls = info.addresses.map(function (a) { return '<code>' + a.url + '</code>'; }).join(' 或 ');
          lanHintEl.innerHTML =
            'iPad mini 4 同 Wi-Fi 下用 Safari 打开 ' + urls +
            ' → 点分享按钮 → <b>添加到主屏幕</b>，即可全屏无边框独立运行。';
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

  // Main animation loop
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
