(function () {
  const STORAGE_PREFS_KEY = 'lf_prefs_v3';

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
    matMode: saved.matMode || 'auto',
    nightDim: saved.nightDim !== undefined ? saved.nightDim : true
  };

  // Dedicated 365-Day Living Masterpiece Exhibit
  const masterpiece = window.LF.createMasterpieceArt();

  let drawerOpen = false;
  let fadeTimer = null;
  let toastTimer = null;

  // DOM elements
  const canvas = document.getElementById('artCanvas');
  const ctx = canvas.getContext('2d');
  const aperture = document.getElementById('aperture');
  const workNoEl = document.getElementById('workNo');
  const placardMetaEl = document.getElementById('placardMeta');
  const placardTimeEl = document.getElementById('placardTime');
  const demoBadgeEl = document.getElementById('demoBadge');
  const nightVeilEl = document.getElementById('nightVeil');
  const toastEl = document.getElementById('toast');

  const drawer = document.getElementById('drawer');
  const drawerBackdrop = document.getElementById('drawerBackdrop');
  const btnCloseDrawer = document.getElementById('btnCloseDrawer');
  const hallControlsEl = document.getElementById('hallControls');
  const hallCountLabelEl = document.getElementById('hallCountLabel');
  const galleryControlsEl = document.getElementById('galleryControls');
  const quoteChannelPills = document.getElementById('quoteChannelPills');
  const btnNextQuote = document.getElementById('btnNextQuote');
  const customQuoteInput = document.getElementById('customQuoteInput');
  const btnAddCustomQuote = document.getElementById('btnAddCustomQuote');
  const demoPills = document.getElementById('demoPills');
  const forecastStripEl = document.getElementById('forecastStrip');
  const matPills = document.getElementById('matPills');
  const weatherStatusLabel = document.getElementById('weatherStatusLabel');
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
    if (weather.hour >= 19.2 || weather.hour < 6.0) return 'ink';
    return 'paper';
  }

  function crossfadeAction(fn, toastMsg) {
    canvas.classList.add('is-fading');
    if (fadeTimer) clearTimeout(fadeTimer);
    fadeTimer = setTimeout(function () {
      fn();
      updateUI();
      canvas.classList.remove('is-fading');
      if (toastMsg) showToast(toastMsg);
    }, 200);
  }

  function renderHallControls() {
    if (!hallControlsEl) return;
    hallControlsEl.innerHTML = '';
    const curHall = masterpiece.getHall();
    const counts = masterpiece.getCounts();
    const halls = [
      { k: 'mix', label: '中西合璧 365 日' },
      { k: 'cn', label: '只看中国名画 (' + counts.cn + ')' },
      { k: 'west', label: '只看西方名画 (' + counts.west + ')' }
    ];
    for (let i = 0; i < halls.length; i++) {
      const h = halls[i];
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pill' + (curHall === h.k ? ' active' : '');
      b.textContent = h.label;
      b.addEventListener('click', function () {
        crossfadeAction(function () { masterpiece.setHall(h.k); }, '切换展厅：' + h.label);
      });
      hallControlsEl.appendChild(b);
    }
    if (hallCountLabelEl) {
      hallCountLabelEl.textContent =
        curHall === 'cn'
          ? '宋元明清立轴 / 团扇 / 花鸟'
          : curHall === 'west'
          ? '克利夫兰艺术博物馆 CC0 馆藏'
          : '146 幅中国古画 + 219 幅西方名画';
    }
  }

  function renderGalleryControls() {
    renderHallControls();
    galleryControlsEl.innerHTML = '';
    const cur = masterpiece.getStyle();
    const modeOpts = [
      { k: 'daily365', label: '365日一画（实时光影）' },
      { k: 'weather365', label: '按实时天象换画' }
    ];
    for (let i = 0; i < modeOpts.length; i++) {
      const opt = modeOpts[i];
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pill' + (cur === opt.k ? ' active' : '');
      b.textContent = opt.label;
      b.addEventListener('click', function () {
        crossfadeAction(function () { masterpiece.setStyle(opt.k); }, '名画模式：' + opt.label);
      });
      galleryControlsEl.appendChild(b);
    }

    const fitCur = masterpiece.getFit();
    const fitBtn = document.createElement('button');
    fitBtn.type = 'button';
    fitBtn.className = 'pill' + (fitCur === 'gallery' ? ' active' : '');
    fitBtn.textContent = fitCur === 'gallery' ? '画幅：完整原画装裱' : '画幅：满屏沉浸裁切';
    fitBtn.addEventListener('click', function () {
      const nextFit = masterpiece.getFit() === 'gallery' ? 'immersive' : 'gallery';
      masterpiece.setFit(nextFit);
      updateUI();
      showToast(nextFit === 'gallery' ? '完整原画装裱（1:1 高清无裁切）' : '满屏沉浸模式（1686P 高分）');
    });
    galleryControlsEl.appendChild(fitBtn);

    const prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'pill';
    prevBtn.textContent = '上一幅';
    prevBtn.addEventListener('click', function () {
      crossfadeAction(function () { masterpiece.stepDay(-1); }, '上一幅馆藏');
    });
    galleryControlsEl.appendChild(prevBtn);

    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'pill';
    nextBtn.textContent = '下一幅';
    nextBtn.addEventListener('click', function () {
      crossfadeAction(function () { masterpiece.stepDay(1); }, '下一幅馆藏');
    });
    galleryControlsEl.appendChild(nextBtn);

    const randBtn = document.createElement('button');
    randBtn.type = 'button';
    randBtn.className = 'pill';
    randBtn.textContent = '随机漫游';
    randBtn.addEventListener('click', function () {
      crossfadeAction(function () { masterpiece.randomDay(); }, '从 365 幅馆藏中随机抽取一幅');
    });
    galleryControlsEl.appendChild(randBtn);

    if (masterpiece.getDayOffset() !== 0) {
      const todayBtn = document.createElement('button');
      todayBtn.type = 'button';
      todayBtn.className = 'pill accent-active';
      todayBtn.textContent = '回到今日';
      todayBtn.addEventListener('click', function () {
        crossfadeAction(function () { masterpiece.resetToday(); }, '已回到今日专属馆藏');
      });
      galleryControlsEl.appendChild(todayBtn);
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
        showToast('名言频道：' + ch.label);
      });
      quoteChannelPills.appendChild(b);
    }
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
      const hasRain =
        slot.precipMm >= 0.1 ||
        slot.condition === 'rain' ||
        slot.condition === 'heavy_rain' ||
        slot.condition === 'storm' ||
        slot.condition === 'snow';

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

  function updateUI() {
    const weather = window.LF.weather.getSnapshot();
    const now = new Date();
    const almanac = window.LF.almanac.getAlmanac(now, weather.condition, weather.hour);
    const slotInfo = masterpiece.getCurrentSlotInfo(almanac, weather);

    document.body.setAttribute('data-mat', resolveMatTheme(weather));

    const hallPrefix = slotInfo.hall === 'cn' ? '中国馆' : slotInfo.hall === 'west' ? '西方馆' : '中西合璧';
    workNoEl.textContent =
      hallPrefix + ' · NO. ' + String(slotInfo.slotNumber).padStart(3, '0') + ' / ' + slotInfo.totalCount;

    placardMetaEl.textContent =
      weather.cityName + ' · ' + weather.conditionCn + ' ' + weather.tempC + '° · ' + almanac.solarTerm.name;

    const rawDispHour = typeof weather.displayHour === 'number'
      ? weather.displayHour
      : (now.getHours() + now.getMinutes() / 60);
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

    const dBtns = demoPills.querySelectorAll('.pill');
    for (let i = 0; i < dBtns.length; i++) {
      if (dBtns[i].getAttribute('data-demo') === weather.demoKey) dBtns[i].classList.add('active');
      else dBtns[i].classList.remove('active');
    }

    const mBtns = matPills.querySelectorAll('[data-mat]');
    for (let i = 0; i < mBtns.length; i++) {
      if (mBtns[i].getAttribute('data-mat') === prefs.matMode) mBtns[i].classList.add('active');
      else mBtns[i].classList.remove('active');
    }

    renderGalleryControls();
    renderQuoteChannels();
    renderForecastStrip(weather);

    weatherStatusLabel.textContent = weather.nextChangeSummary || (
      weather.isLiveData ? '已同步 Open-Meteo 实时天气' : '使用本地缓存天象（离线可用）'
    );
    currentCityLabel.textContent = weather.cityName;

    btnNightDim.textContent = '深夜微光护眼：' + (prefs.nightDim ? '开' : '关');
    btnNightDim.classList.toggle('active', prefs.nightDim);
  }

  function setDrawerOpen(open) {
    drawerOpen = Boolean(open);
    drawer.classList.toggle('open', drawerOpen);
    drawerBackdrop.classList.toggle('open', drawerOpen);
    if (drawerOpen) updateUI();
  }

  window.LF.weather.onChange(function () { updateUI(); });
  masterpiece.onCatalogReady(function () { updateUI(); });
  if (window.LF.quotes) {
    window.LF.quotes.onChange(function () { renderQuoteChannels(); });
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

  btnNextQuote.addEventListener('click', function () {
    if (window.LF.quotes) {
      window.LF.quotes.nextQuote();
      showToast('已换一句新名言');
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
      showToast('已存入私藏名言并立即展出');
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

  // Touch swipe flips smoothly through the 365 museum paintings; tap opens curator drawer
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
      const delta = dx < 0 ? 1 : -1;
      crossfadeAction(function () { masterpiece.stepDay(delta); }, delta > 0 ? '下一幅馆藏' : '上一幅馆藏');
    } else if (Math.abs(dx) < 12 && Math.abs(dy) < 12 && dt < 350) {
      setDrawerOpen(true);
    }
  }, { passive: true });

  frameShell.addEventListener('click', function () {
    if (Date.now() - touchStartTime < 450) return;
    setDrawerOpen(!drawerOpen);
  });

  window.addEventListener('keydown', function (e) {
    if (document.activeElement === citySearchInput || document.activeElement === customQuoteInput) return;
    if (e.key === 'ArrowRight') {
      crossfadeAction(function () { masterpiece.stepDay(1); }, '下一幅馆藏');
    } else if (e.key === 'ArrowLeft') {
      crossfadeAction(function () { masterpiece.stepDay(-1); }, '上一幅馆藏');
    } else if (e.key === '0') {
      crossfadeAction(function () { masterpiece.resetToday(); }, '已回到今日专属馆藏');
    } else if (e.key === 'Escape') {
      setDrawerOpen(false);
    } else if (e.key === ' ' || e.key === 'm' || e.key === 'M') {
      e.preventDefault();
      setDrawerOpen(!drawerOpen);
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

  // Refresh clock & live painting number every 15 seconds
  setInterval(updateUI, 15000);

  // Also refresh UI once masterpieces-365.json finishes loading
  setTimeout(updateUI, 800);

  // Environment hint
  const isStaticPages = window.location && /\.github\.io$/i.test(window.location.hostname);
  if (isStaticPages) {
    lanHintEl.innerHTML =
      '当前运行在 <b>HTTPS 独立云端版</b>：点 Safari 分享 → <b>添加到主屏幕</b> 即可全屏常亮；左右滑动可翻看 365 日馆藏。';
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

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function () {});
    });
  }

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

      masterpiece.render(ctx, w, h, t, {
        weather,
        almanac,
        audioFrame: { energy: 0 }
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
  updateUI();
  requestAnimationFrame(frameLoop);
})();
