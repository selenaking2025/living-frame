(function () {
  const LF = window.LF;
  const PREFS_KEY = 'lf_prefs_v4';

  const prefs = (function () {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}'); } catch (e) {}
    return {
      tone: saved.tone === 'light' || saved.tone === 'dark' ? saved.tone : 'auto',
      nightDim: saved.nightDim !== false
    };
  })();
  function savePrefs() {
    try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch (e) {}
  }

  const art = LF.createMasterpieceArt();

  const $ = function (id) { return document.getElementById(id); };
  const page = $('page');
  const plate = $('plate');
  const canvas = $('artCanvas');
  const ctx = canvas.getContext('2d');
  const sheet = $('sheet');
  const scrim = $('sheetScrim');
  const toastEl = $('toast');

  const MONTH_CN = ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'];
  const MONTH_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const WEEK = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
  const HALL_NAME = { mix: '中西合璧', cn: '中国历代', west: '西方馆藏' };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function clockText(hFloat) {
    const h = Math.floor(((hFloat % 24) + 24) % 24);
    const m = Math.floor((hFloat - Math.floor(hFloat)) * 60) % 60;
    return pad2(h) + ':' + pad2(m);
  }

  let toastTimer = null;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-visible'); }, 2000);
  }

  // ------------------------------------------------------------ live state cache
  // Weather + almanac are refreshed once a second (or on change), never per frame.
  const live = { weather: null, almanac: null, now: null, hour: 0, tone: 'light' };

  function refreshLive() {
    const w = LF.weather.getSnapshot();
    const now = LF.weather.getCityNow();
    live.weather = w;
    live.now = now;
    live.hour = w.isDemo ? w.displayHour : now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600;
    live.almanac = LF.almanac.getAlmanac(now, w.condition, w.hour);
    live.tone = prefs.tone !== 'auto' ? prefs.tone : (w.hour >= 18 || w.hour < 6.5 ? 'dark' : 'light');
  }

  // ------------------------------------------------------------ calendar head
  const textCache = {};
  function setText(id, value, html) {
    if (textCache[id] === value) return;
    textCache[id] = value;
    if (html) $(id).innerHTML = value;
    else $(id).textContent = value;
  }

  function renderCalendar() {
    const now = live.now;
    const w = live.weather;
    const alm = live.almanac;

    if (document.body.getAttribute('data-tone') !== live.tone) {
      document.body.setAttribute('data-tone', live.tone);
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', live.tone === 'dark' ? '#111214' : '#F7F4EC');
    }

    const dow = now.getDay();
    setText('dDay', String(now.getDate()));
    setText('dMonth', MONTH_CN[now.getMonth()]);
    setText('dEn', MONTH_EN[now.getMonth()] + ' ' + now.getFullYear());
    setText('dWeek', WEEK[dow]);
    $('dWeek').classList.toggle('is-weekend', dow === 0 || dow === 6);

    const sc = LF.almanac.getShichen(live.hour);
    setText('cTime', clockText(live.hour));
    setText('cShichen', sc.label);
    setText('cAlias', sc.alias);

    const termName = alm.solarTerm.name;
    setText('seal', termName);
    $('seal').classList.toggle('is-today', alm.solarTerm.dayInto === 1);
    setText('aLunar', LF.almanac.getGanzhiYear(now) + '年　农历' + alm.lunar);
    setText('aMoon', alm.moon.name);
    // Join the outer semicircle to an elliptical arc for the lunar terminator.
    const waxing = alm.moon.phase < 0.5 ? 1 : 0;
    const radius = (7.5 * Math.abs(1 - alm.moon.illumination / 50)).toFixed(2);
    const sweep = alm.moon.illumination > 50 ? waxing : 1 - waxing;
    const phasePath = 'M9 1.5a7.5 7.5 0 0 ' + waxing + ' 0 15A' + radius + ' 7.5 0 0 ' + sweep + ' 9 1.5';
    if ($('moonPhase').getAttribute('d') !== phasePath) $('moonPhase').setAttribute('d', phasePath);
    setText('aNote', forecastNote(w));

    const preview = w.isDemo ? '<span class="preview">预演</span>' : '';
    setText('aWeather', preview + weatherIcon(w.condition, w.hour < 6.5 || w.hour >= 18) +
      '<span class="city">' + esc(w.cityName) + '</span><span class="condition">' +
      esc(w.conditionCn) + '</span><b>' + w.tempC + '°</b>', true);

    const realHour = now.getHours() + now.getMinutes() / 60;
    $('nightVeil').style.opacity = prefs.nightDim && !w.isDemo && (realHour >= 23 || realHour < 6.25) ? '0.38' : '0';
  }

  // ------------------------------------------------------------ caption & layout
  // The calendar shares the artwork's height on landscape displays. Wide
  // panoramas get the whole row, even on a horizontal iPad.
  let currentLayout = '';
  let currentPiece = null;
  let captionKey = '';

  function applyLayout() {
    const ratio = currentPiece.w / currentPiece.h || 1;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const side = (w >= 700 && (w > h || ratio < 0.62)) || (w > h && h <= 500);
    const panorama = side && h > 500 && ratio > Math.max(1.5, w / h * 1.12);
    const layout = panorama ? 'wide' : side ? 'side' : 'stack';
    if (layout !== currentLayout) {
      page.classList.remove('mat-stack', 'mat-side', 'mat-wide');
      page.classList.add('mat-' + layout);
      currentLayout = layout;
    }
    page.style.setProperty('--ratio', ratio);
    page.classList.toggle('is-immersive', art.getFit() === 'immersive');
  }

  function renderCaption() {
    const info = art.getSlotInfo(live.almanac, live.weather);
    const p = info.piece;
    const quote = art.resolveQuote(p, live.almanac, live.weather);
    const key = [info.hall, info.slotNumber, info.totalCount, p.cat, p.id, art.getFit(),
      info.matchedMood, art.getDayOffset(), quote.text, quote.source].join('|');
    if (key === captionKey) return;
    captionKey = key;
    currentPiece = p;
    applyLayout();

    const isCn = p.cat === 'cn';
    const title = p.tc || p.t;
    const artist = isCn ? [p.dy, p.ac] : [p.ac, p.a];
    const details = [isCn ? p.med : p.y, p.d && p.d.replace(/\s+/g, '\u00A0')];
    setText('hallName', HALL_NAME[info.hall]);
    setText('selection', info.matchedMood ? '随天气换画' : '每日一画');
    setText('capNo', String(info.slotNumber || 1).padStart(3, '0'));
    setText('capTotal', String(info.totalCount));
    setText('capTitle', title);
    $('capTitle').classList.toggle('is-latin', !/[\u4e00-\u9fff]/.test(title));
    $('capTitle').classList.toggle('is-long', title.length > 36);
    $('capTitle').classList.toggle('is-extended', title.length > 80);
    $('capTitle').title = title;
    setText('capArtist', artist.filter(Boolean).join(' · '));
    setText('capMeta', details.filter(Boolean).join('　·　'));
    setText('capSource', quote.source || '');
    // Only balanced Chinese couplets are suited to a pair of upright lines.
    const couplet = /^[\u4e00-\u9fff]{4,7}，[\u4e00-\u9fff]{4,7}。?$/.test(quote.text) && (quote.source || '').length < 9;
    $('verse').classList.toggle('is-couplet', couplet);
    const verse = esc(quote.text);
    setText('capVerse', couplet ? verse.replace('，', '，<br>') : verse, true);
    $('todayChip').disabled = art.getDayOffset() === 0;
    resizeCanvas();
  }

  function forecastNote(w) {
    if (w.isDemo && !w.isForecastPreview) return '预演中 · 点「实况」恢复';
    const s = (w.nextChangeSummary || '').replace(/^预报：/, '');
    if (/平稳/.test(s)) {
      const m = s.match(/日出 (\d\d:\d\d).*日落 (\d\d:\d\d)/);
      return m ? '日出 ' + m[1] + '　日落 ' + m[2] : s;
    }
    return s;
  }

  // ------------------------------------------------------------ canvas
  let dpr = 1;
  let framePad = 0;
  function resizeCanvas() {
    const r = plate.getBoundingClientRect();
    framePad = parseFloat(getComputedStyle(plate).getPropertyValue('--frame-pad')) || 0;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.max(50, Math.round(r.width * dpr));
    const ch = Math.max(50, Math.round(r.height * dpr));
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw;
      canvas.height = ch;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  let lastFrame = 0;
  let t0 = 0;
  function frame(ts) {
    requestAnimationFrame(frame);
    if (!t0) t0 = ts;
    if (ts - lastFrame < 32) return; // ~30fps is plenty for drifting rain
    lastFrame = ts;
    const w = canvas.width / dpr;
    const h = canvas.height / dpr;
    if (!live.weather || w < 10 || h < 10) return;
    art.render(ctx, w, h, (ts - t0) / 1000, {
      weather: live.weather,
      almanac: live.almanac,
      tone: live.tone,
      pad: framePad,
      dpr: dpr
    });
    const state = art.getState();
    if (plate.dataset.state !== state) {
      plate.dataset.state = state;
      setText('artStatus', state === 'failed' ? '画作暂时无法加载' : state === 'loading' ? '正在加载画作…' : '');
    }
  }

  // ------------------------------------------------------------ navigation
  function go(fn, msg) {
    fn();
    refreshLive();
    renderCaption();
    if (sheet.classList.contains('is-open')) renderSheet();
    if (msg) toast(msg);
  }
  const prev = function () { go(function () { art.stepDay(-1); }); };
  const next = function () { go(function () { art.stepDay(1); }); };
  const today = function () { go(function () { art.resetToday(); }, '回到今日之画'); };

  // ------------------------------------------------------------ sheet
  let activeTab = 'art';

  function toggleView() {
    const focused = page.classList.toggle('is-focused');
    const label = focused ? '退出专注赏画' : '专注赏画';
    $('viewToggle').setAttribute('aria-pressed', String(focused));
    $('viewToggle').setAttribute('aria-label', label);
    $('viewToggle').title = label;
    resizeCanvas();
  }

  let opener;
  function openSheet(tab) {
    if (tab) activeTab = tab;
    opener = document.activeElement;
    renderSheet();
    sheet.classList.add('is-open');
    scrim.classList.add('is-open');
    sheet.removeAttribute('inert');
    sheet.setAttribute('aria-hidden', 'false');
    sheet.querySelector('.sheet-tab.is-active').focus({ preventScroll: true });
    page.setAttribute('inert', '');
  }
  function closeSheet() {
    sheet.classList.remove('is-open');
    scrim.classList.remove('is-open');
    page.removeAttribute('inert');
    if (opener && opener !== document.body) opener.focus({ preventScroll: true });
    else if (sheet.contains(document.activeElement)) document.activeElement.blur();
    sheet.setAttribute('aria-hidden', 'true');
    sheet.setAttribute('inert', '');
  }

  function seg(container, options, current, onPick) {
    container.innerHTML = '';
    options.forEach(function (o) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = o.k === current ? 'is-active' : '';
      b.innerHTML = esc(o.label) + (o.small ? '<small>' + esc(o.small) + '</small>' : '');
      b.addEventListener('click', function () { onPick(o.k); });
      container.appendChild(b);
    });
  }

  function chip(label, active, onClick) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip' + (active ? ' is-active' : '');
    b.textContent = label;
    b.addEventListener('click', onClick);
    return b;
  }

  function weatherIcon(cond, night) {
    const s = 'fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"';
    const cloud = '<path ' + s + ' d="M7.5 16.5h9.2a3.3 3.3 0 0 0 .4-6.6A4.8 4.8 0 0 0 8 9.3a3.6 3.6 0 0 0-.5 7.2z"/>';
    const cloudUp = '<path ' + s + ' d="M7.5 13.5h9.2a3.3 3.3 0 0 0 .4-6.6A4.8 4.8 0 0 0 8 6.3a3.6 3.6 0 0 0-.5 7.2z"/>';
    let body;
    if (cond === 'rain' || cond === 'heavy_rain') {
      body = cloudUp + '<path ' + s + ' d="M9 16l-1 3M12.5 16l-1 3M16 16l-1 3"/>';
    } else if (cond === 'storm') {
      body = cloudUp + '<path ' + s + ' d="M12.5 15l-2 3h3l-2 3"/>';
    } else if (cond === 'snow') {
      body = cloudUp + '<path ' + s + ' d="M9 17.5h.01M12.5 19h.01M16 17.5h.01M10.5 20.5h.01M14.5 20.5h.01" stroke-width="2"/>';
    } else if (cond === 'fog') {
      body = '<path ' + s + ' d="M5 9h14M3.5 12.5h17M5 16h14"/>';
    } else if (cond === 'cloudy') {
      body = cloud;
    } else if (cond === 'partly_cloudy') {
      body = (night
        ? '<path ' + s + ' d="M11 4.5a5 5 0 1 0 5.5 6.3A4 4 0 0 1 11 4.5z"/>'
        : '<circle ' + s + ' cx="9" cy="8" r="2.6"/><path ' + s + ' d="M9 3v1.2M4 8h1.2M5.5 4.5l.9.9"/>') +
        '<path ' + s + ' d="M9.5 18h8a2.8 2.8 0 0 0 .3-5.6 4 4 0 0 0-7.6-.6 3.1 3.1 0 0 0-.7 6.2z"/>';
    } else {
      body = night
        ? '<path ' + s + ' d="M15.5 4.5a7.5 7.5 0 1 0 4 12.6A6 6 0 0 1 15.5 4.5z"/>'
        : '<circle ' + s + ' cx="12" cy="12" r="3.6"/><path ' + s + ' d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M6 6l1.4 1.4M16.6 16.6L18 18M6 18l1.4-1.4M16.6 7.4L18 6"/>';
    }
    return '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">' + body + '</svg>';
  }

  function renderArtPanel() {
    const counts = art.getCounts();
    seg($('segHall'), [
      { k: 'mix', label: '中西合璧', small: counts.mix + ' 日' },
      { k: 'cn', label: '中国历代', small: counts.cn + ' 幅' },
      { k: 'west', label: '西方馆藏', small: counts.west + ' 幅' }
    ], art.getHall(), function (k) { go(function () { art.setHall(k); }, '已切换：' + HALL_NAME[k]); });

    seg($('segStyle'), [
      { k: 'daily365', label: '每日一画', small: '按日期' },
      { k: 'weather365', label: '随天气换画', small: '雨雪雾夜各有其画' }
    ], art.getStyle(), function (k) { go(function () { art.setStyle(k); }); });

    seg($('segFit'), [
      { k: 'gallery', label: '原作比例', small: '完整不裁切' },
      { k: 'immersive', label: '满幅', small: '铺满画面' }
    ], art.getFit(), function (k) { go(function () { art.setFit(k); }); });

    $('btnToday').disabled = art.getDayOffset() === 0;
    $('btnToday').style.opacity = art.getDayOffset() === 0 ? '0.4' : '1';
  }

  function renderSkyPanel() {
    const w = live.weather;
    $('cityNow').textContent = w.cityName;
    $('skySummary').textContent = (w.nextChangeSummary || '').replace(/^预报：/, '');

    const presets = $('cityPresets');
    presets.innerHTML = '';
    LF.weather.PRESET_CITIES.forEach(function (c) {
      presets.appendChild(chip(c.name, c.name === w.cityName, function () {
        LF.weather.setCity(c);
        toast('城市：' + c.name);
      }));
    });

    const strip = $('forecastStrip');
    strip.innerHTML = '';
    const hours = LF.weather.getUpcomingHours ? LF.weather.getUpcomingHours(12) : [];
    hours.forEach(function (s) {
      const active = w.isForecastPreview ? w.previewSlotIndex === s.index : (!w.isDemo && s.isNow);
      const night = s.hour < w.sunriseHour || s.hour >= w.sunsetHour;
      const rain = s.precipMm >= 0.1 ? s.precipMm.toFixed(1) + 'mm' : s.precipProb >= 35 ? s.precipProb + '%' : '';
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'fc' + (active ? ' is-active' : '');
      b.innerHTML =
        '<span class="fc-time">' + s.label + '</span>' +
        weatherIcon(s.condition, night) +
        '<span class="fc-temp">' + s.tempC + '°</span>' +
        '<span class="fc-rain">' + rain + '</span>';
      b.addEventListener('click', function () {
        LF.weather.setForecastSlot(s.isNow ? null : s.index);
        toast(s.isNow ? '已回到此刻' : '预演 ' + s.label + ' · ' + s.conditionCn);
      });
      strip.appendChild(b);
    });

    const demos = $('demoChips');
    demos.innerHTML = '';
    const list = [
      ['live', '实况'], ['dawn_mist', '晨雾'], ['clear_day', '晴午'], ['golden_dusk', '黄昏'],
      ['night_rain', '夜雨'], ['snow_night', '初雪'], ['storm_dusk', '雷雨']
    ];
    list.forEach(function (d) {
      const active = d[0] === 'live' ? (!w.isDemo) : w.demoKey === d[0];
      demos.appendChild(chip(d[1], active, function () {
        LF.weather.setDemoScene(d[0]);
        toast(d[0] === 'live' ? '已回到实况' : '预演：' + d[1]);
      }));
    });
  }

  function renderVersePanel() {
    const box = $('quoteChips');
    box.innerHTML = '';
    const current = LF.quotes.getChannel();
    const customCount = LF.quotes.getCustomQuotes().length;
    LF.quotes.CHANNELS.forEach(function (ch) {
      const label = ch.id === 'custom' && customCount ? ch.label + ' ' + customCount : ch.label;
      box.appendChild(chip(label, ch.id === current, function () {
        if (ch.id === 'custom' && !LF.quotes.getCustomQuotes().length) {
          toast('先在下面写一句');
          $('customQuoteInput').focus();
          return;
        }
        LF.quotes.setChannel(ch.id);
        renderVersePanel();
        renderCaption();
      }));
    });
  }

  function renderLookPanel() {
    seg($('segTone'), [
      { k: 'auto', label: '自动', small: '随日出日落' },
      { k: 'light', label: '宣纸', small: '始终浅色' },
      { k: 'dark', label: '墨色', small: '始终深色' }
    ], prefs.tone, function (k) {
      prefs.tone = k;
      savePrefs();
      refreshLive();
      renderCalendar();
      renderLookPanel();
    });
    $('nightDimToggle').checked = prefs.nightDim;
  }

  function renderSheet() {
    document.querySelectorAll('.sheet-tab').forEach(function (b) {
      b.classList.toggle('is-active', b.getAttribute('data-tab') === activeTab);
    });
    document.querySelectorAll('.panel').forEach(function (p) {
      p.classList.toggle('is-active', p.getAttribute('data-panel') === activeTab);
    });
    if (activeTab === 'art') renderArtPanel();
    if (activeTab === 'sky') renderSkyPanel();
    if (activeTab === 'verse') renderVersePanel();
    if (activeTab === 'look') renderLookPanel();
  }

  $('sheetTabs').addEventListener('click', function (e) {
    const tab = e.target.closest('[data-tab]');
    if (!tab) return;
    activeTab = tab.getAttribute('data-tab');
    renderSheet();
  });
  $('sheetClose').addEventListener('click', closeSheet);
  scrim.addEventListener('click', closeSheet);
  $('btnPrev').addEventListener('click', prev);
  $('btnNext').addEventListener('click', next);
  $('btnToday').addEventListener('click', today);
  function random() { go(function () { art.randomDay(); }, '随机翻到一幅'); }
  $('btnRandom').addEventListener('click', random);
  $('pageRandom').addEventListener('click', random);
  $('pagePrev').addEventListener('click', prev);
  $('pageNext').addEventListener('click', next);
  $('todayChip').addEventListener('click', today);
  $('viewToggle').addEventListener('click', toggleView);
  $('curate').addEventListener('click', function () { openSheet(); });
  page.querySelectorAll('[data-open]').forEach(function (button) {
    button.addEventListener('click', function () { openSheet(button.dataset.open); });
  });

  $('btnNextQuote').addEventListener('click', function () {
    LF.quotes.nextQuote();
    renderCaption();
    toast('换了一句');
  });
  function saveQuote() {
    const raw = $('customQuoteInput').value.trim();
    if (!raw) return;
    const i = raw.lastIndexOf('—');
    const text = i > 1 ? raw.slice(0, i).trim() : raw;
    const src = i > 1 ? raw.slice(i + 1).trim() : '';
    if (LF.quotes.addCustomQuote(text, src || '私人札记')) {
      $('customQuoteInput').value = '';
      renderVersePanel();
      renderCaption();
      toast('已收藏，并题在画旁');
    }
  }
  $('btnAddCustomQuote').addEventListener('click', saveQuote);
  $('customQuoteInput').addEventListener('keydown', function (e) { if (e.key === 'Enter') saveQuote(); });

  $('nightDimToggle').addEventListener('change', function (e) {
    prefs.nightDim = e.target.checked;
    savePrefs();
    renderCalendar();
  });

  async function searchCity() {
    const q = $('citySearchInput').value.trim();
    const box = $('cityResults');
    if (!q) return;
    box.innerHTML = '<p>正在查找…</p>';
    const list = await LF.weather.searchCity(q);
    box.innerHTML = '';
    if (!list.length) {
      box.innerHTML = '<p>没有找到，换个写法试试。</p>';
      return;
    }
    list.forEach(function (c) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = c.display;
      b.addEventListener('click', function () {
        LF.weather.setCity(c);
        box.innerHTML = '';
        $('citySearchInput').value = '';
        toast('城市：' + c.name);
      });
      box.appendChild(b);
    });
  }
  $('btnCitySearch').addEventListener('click', searchCity);
  $('citySearchInput').addEventListener('keydown', function (e) { if (e.key === 'Enter') searchCity(); });

  // ------------------------------------------------------------ gestures
  let tx = 0;
  let ty = 0;
  let tt = 0;
  function tapPage() {
    if (page.classList.contains('is-focused')) toggleView();
    else openSheet();
  }
  page.addEventListener('touchstart', function (e) {
    if (e.touches.length !== 1) { tt = 0; return; }
    tx = e.touches[0].clientX;
    ty = e.touches[0].clientY;
    tt = Date.now();
  }, { passive: true });
  page.addEventListener('touchend', function (e) {
    if (!tt || e.target.closest('button') || e.changedTouches.length !== 1 || sheet.classList.contains('is-open')) return;
    const dx = e.changedTouches[0].clientX - tx;
    const dy = e.changedTouches[0].clientY - ty;
    const dt = Date.now() - tt;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4 && dt < 700) {
      if (e.cancelable) e.preventDefault();
      if (dx < 0) next();
      else prev();
    }
  }, { passive: false });
  // Let the browser issue one click for a tap. Opening on touchend also
  // sent the synthesized click to the newly visible backdrop.
  page.addEventListener('click', function (e) {
    if (e.target.closest('button')) return;
    if (!sheet.classList.contains('is-open')) tapPage();
  });

  window.addEventListener('keydown', function (e) {
    if (e.target && e.target.tagName === 'INPUT') return;
    if (e.key === 'ArrowRight') next();
    else if (e.key === 'ArrowLeft') prev();
    else if (e.key === '0') today();
    else if (e.key === 'Escape') {
      if (sheet.classList.contains('is-open')) closeSheet();
      else if (page.classList.contains('is-focused')) toggleView();
    }
    else if (e.key === ' ' && e.target.tagName === 'BUTTON' && !e.target.classList.contains('sheet-tab')) return;
    else if (e.key === ' ' || e.key === 'm' || e.key === 'M') {
      e.preventDefault();
      if (sheet.classList.contains('is-open')) closeSheet();
      else openSheet();
    }
  });

  // ------------------------------------------------------------ wiring & ticks
  function tick() {
    refreshLive();
    renderCalendar();
    renderCaption();
  }

  LF.weather.onChange(function () {
    tick();
    if (sheet.classList.contains('is-open')) renderSheet();
  });
  art.onCatalogReady(function () {
    tick();
    if (sheet.classList.contains('is-open')) renderSheet();
  });
  LF.quotes.onChange(function () { renderCaption(); });

  window.addEventListener('resize', function () { applyLayout(); resizeCanvas(); });
  window.addEventListener('orientationchange', function () { setTimeout(function () { applyLayout(); resizeCanvas(); }, 200); });
  if (window.ResizeObserver) new ResizeObserver(resizeCanvas).observe(plate);

  // a one-pixel drift every few minutes so a static frame never burns in
  let drift = 0;
  setInterval(function () {
    drift = (drift + 1) % 4;
    const o = [[0, 0], [1, 0], [1, 1], [0, 1]][drift];
    page.style.transform = 'translate(' + o[0] + 'px,' + o[1] + 'px)';
  }, 5 * 60 * 1000);

  setInterval(tick, 1000);

  const isPages = /\.github\.io$/i.test(location.hostname);
  if (!isPages) {
    fetch('./api/info').then(function (r) { return r.ok ? r.json() : null; }).then(function (info) {
      if (info && info.addresses && info.addresses.length) {
        $('installHint').textContent = 'iPad 与这台电脑同一 Wi-Fi 时，用 Safari 打开 ' + info.addresses[0].url + ' → 分享 → 添加到主屏幕；再把自动锁定设为永不。';
      }
    }).catch(function () {});
  }

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function () {});
    });
  }

  refreshLive();
  renderCalendar();
  renderCaption();
  LF.weather.start();
  requestAnimationFrame(frame);
})();
