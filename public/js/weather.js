(function () {
  window.LF = window.LF || {};

  const STORAGE_CITY_KEY = 'lf_city_v1';
  const STORAGE_WEATHER_KEY = 'lf_weather_cache_v2';

  const PRESET_CITIES = [
    { name: '上海', lat: 31.2304, lon: 121.4737 },
    { name: '北京', lat: 39.9042, lon: 116.4074 },
    { name: '杭州', lat: 30.2741, lon: 120.1551 },
    { name: '深圳', lat: 22.5431, lon: 114.0579 },
    { name: '成都', lat: 30.5728, lon: 104.0668 },
    { name: '京都', lat: 35.0116, lon: 135.7681 },
    { name: '旧金山', lat: 37.7749, lon: -122.4194 }
  ];

  // Quick atmospheric demo moods (independent of live forecast)
  const DEMO_SCENES = {
    live: null,
    dawn_mist: { label: '晨雾微明', condition: 'fog', conditionCn: '晨雾', hour: 6.4, tempC: 11, windKmh: 6, humidity: 88, cloudCover: 72, precipMm: 0, precipIntensity: 0 },
    clear_day: { label: '晴日清风', condition: 'clear', conditionCn: '晴朗', hour: 13.5, tempC: 22, windKmh: 10, humidity: 48, cloudCover: 12, precipMm: 0, precipIntensity: 0 },
    golden_dusk: { label: '暮色流金', condition: 'partly_cloudy', conditionCn: '微云', hour: 17.8, tempC: 18, windKmh: 12, humidity: 58, cloudCover: 38, precipMm: 0, precipIntensity: 0 },
    night_rain: { label: '夜雨听轩', condition: 'rain', conditionCn: '细雨', hour: 21.5, tempC: 14, windKmh: 18, humidity: 91, cloudCover: 92, precipMm: 1.6, precipIntensity: 0.62 },
    snow_night: { label: '初雪静夜', condition: 'snow', conditionCn: '小雪', hour: 22.8, tempC: -1, windKmh: 9, humidity: 82, cloudCover: 88, precipMm: 1.1, precipIntensity: 0.58 },
    storm_dusk: { label: '骤雨初歇', condition: 'storm', conditionCn: '雷雨', hour: 18.7, tempC: 16, windKmh: 34, humidity: 94, cloudCover: 98, precipMm: 6.4, precipIntensity: 0.96 }
  };

  function mapWmoCode(code) {
    if (code === 0) return { condition: 'clear', label: '晴朗' };
    if (code === 1 || code === 2) return { condition: 'partly_cloudy', label: '少云' };
    if (code === 3) return { condition: 'cloudy', label: '多云' };
    if (code === 45 || code === 48) return { condition: 'fog', label: '薄雾' };
    if ((code >= 51 && code <= 57) || (code >= 61 && code <= 63) || code === 80) {
      return { condition: 'rain', label: '小雨' };
    }
    if (code === 65 || code === 66 || code === 67 || code === 81 || code === 82) {
      return { condition: 'heavy_rain', label: '大雨' };
    }
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
      return { condition: 'snow', label: '飘雪' };
    }
    if (code >= 95) return { condition: 'storm', label: '雷雨' };
    return { condition: 'partly_cloudy', label: '微阴' };
  }

  function isPrecipCondition(cond) {
    return cond === 'rain' || cond === 'heavy_rain' || cond === 'snow' || cond === 'storm';
  }

  function precipToIntensity(mm, cond) {
    if (!isPrecipCondition(cond) && (!mm || mm <= 0)) return 0;
    const base = cond === 'storm' ? 0.85 : cond === 'heavy_rain' ? 0.78 : cond === 'snow' ? 0.52 : 0.42;
    if (!mm || mm <= 0) return base;
    // Map 0.1mm..6mm smoothly into 0.25..1.0
    const scaled = 0.24 + Math.min(0.76, Math.sqrt(mm / 5.5) * 0.76);
    return Math.max(0.22, Math.min(1, scaled));
  }

  function parseIsoHour(isoStr) {
    // Format: "2026-12-04T06:39"
    if (!isoStr || typeof isoStr !== 'string') return null;
    const tPart = isoStr.split('T')[1];
    if (!tPart) return null;
    const segs = tPart.split(':');
    const h = parseInt(segs[0], 10);
    const m = parseInt(segs[1] || '0', 10);
    if (isNaN(h) || isNaN(m)) return null;
    return h + m / 60;
  }

  function formatHourClock(hFloat) {
    const h = ((Math.floor(hFloat) % 24) + 24) % 24;
    const m = Math.round((hFloat - Math.floor(hFloat)) * 60) % 60;
    return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
  }

  // Convert real local wall-clock hour into canonical solar-equivalent hour
  // so every artwork's dawn/dusk palettes align with the city's ACTUAL astronomical sunrise & sunset!
  function mapToSolarHour(rawHour, sunriseHour, sunsetHour) {
    const sr = typeof sunriseHour === 'number' ? sunriseHour : 6.5;
    const ss = typeof sunsetHour === 'number' ? sunsetHour : 18.0;
    const h = ((rawHour % 24) + 24) % 24;

    if (h < sr) {
      // Midnight (0) .. actual sunrise (sr) -> canonical 0 .. 6.5
      return (h / Math.max(1, sr)) * 6.5;
    }
    if (h <= ss) {
      // Actual sunrise (sr) .. actual sunset (ss) -> canonical 6.5 .. 18.0
      const span = Math.max(4, ss - sr);
      return 6.5 + ((h - sr) / span) * 11.5;
    }
    // Actual sunset (ss) .. midnight (24) -> canonical 18.0 .. 24.0
    const nightSpan = Math.max(2, 24 - ss);
    return 18.0 + ((h - ss) / nightSpan) * 6.0;
  }

  function loadSavedCity() {
    try {
      const raw = localStorage.getItem(STORAGE_CITY_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return PRESET_CITIES[0];
  }

  function loadCachedWeather() {
    try {
      const raw = localStorage.getItem(STORAGE_WEATHER_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return null;
  }

  const state = {
    city: loadSavedCity(),
    data: loadCachedWeather() || {
      utcOffsetSeconds: 28800,
      sunriseHour: 6.6,
      sunsetHour: 17.0,
      current: {
        condition: 'partly_cloudy',
        conditionCn: '微云',
        tempC: 18,
        windKmh: 10,
        humidity: 60,
        precipMm: 0,
        cloudCover: 35,
        timeIso: ''
      },
      hourly: [],
      fetchedAt: 0,
      isLiveData: false
    },
    demoKey: 'live',
    // Optional preview of a specific upcoming forecast hour (null = live real-time)
    previewSlotIndex: null,
    listeners: []
  };

  function notify() {
    const snap = getSnapshot();
    for (let i = 0; i < state.listeners.length; i++) {
      try { state.listeners[i](snap); } catch (e) {}
    }
  }

  // Get current wall-clock Date components in the selected city's timezone
  function getCityClock() {
    const offsetSec = typeof state.data.utcOffsetSeconds === 'number'
      ? state.data.utcOffsetSeconds
      : -new Date().getTimezoneOffset() * 60;
    const shifted = new Date(Date.now() + offsetSec * 1000);
    const y = shifted.getUTCFullYear();
    const mo = String(shifted.getUTCMonth() + 1).padStart(2, '0');
    const d = String(shifted.getUTCDate()).padStart(2, '0');
    const h = shifted.getUTCHours();
    const m = shifted.getUTCMinutes();
    const s = shifted.getUTCSeconds();
    return {
      isoHourKey: y + '-' + mo + '-' + d + 'T' + String(h).padStart(2, '0') + ':00',
      hourFloat: h + m / 60 + s / 3600,
      minuteFraction: (m + s / 60) / 60
    };
  }

  function getCityNow() {
    const offsetSec = typeof state.data.utcOffsetSeconds === 'number'
      ? state.data.utcOffsetSeconds
      : -new Date().getTimezoneOffset() * 60;
    const s = new Date(Date.now() + offsetSec * 1000);
    return new Date(s.getUTCFullYear(), s.getUTCMonth(), s.getUTCDate(), s.getUTCHours(), s.getUTCMinutes(), s.getUTCSeconds());
  }

  function findCurrentHourlyIndex(isoHourKey) {
    const list = state.data.hourly || [];
    for (let i = 0; i < list.length; i++) {
      if (list[i].time === isoHourKey) return i;
    }
    return -1;
  }

  function getUpcomingHours(count) {
    const list = state.data.hourly || [];
    if (!list.length) return [];
    const clock = getCityClock();
    let startIdx = findCurrentHourlyIndex(clock.isoHourKey);
    if (startIdx < 0) startIdx = 0;

    const out = [];
    const limit = Math.min(list.length, startIdx + (count || 12));
    for (let i = startIdx; i < limit; i++) {
      const slot = list[i];
      const hFloat = parseIsoHour(slot.time) || 0;
      const isNowSlot = i === startIdx;
      out.push({
        index: i,
        isNow: isNowSlot,
        time: slot.time,
        hour: hFloat,
        label: isNowSlot ? '此刻' : String(Math.floor(hFloat)).padStart(2, '0') + ':00',
        condition: slot.condition,
        conditionCn: slot.conditionCn,
        tempC: Math.round(slot.tempC),
        precipMm: slot.precipMm,
        precipProb: slot.precipProb,
        cloudCover: slot.cloudCover,
        windKmh: Math.round(slot.windKmh)
      });
    }
    return out;
  }

  function buildNextChangeSummary(upcoming, currentCond, sunriseHour, sunsetHour) {
    if (!upcoming || upcoming.length < 2) {
      return '日出 ' + formatHourClock(sunriseHour) + ' · 日落 ' + formatHourClock(sunsetHour);
    }

    // Look for upcoming precipitation window (e.g. "03:00–04:00 预计小雨")
    if (!isPrecipCondition(currentCond)) {
      let rainStart = -1;
      let rainEnd = -1;
      let peakMm = 0;
      let rainLabel = '小雨';
      for (let i = 1; i < upcoming.length; i++) {
        const s = upcoming[i];
        if (isPrecipCondition(s.condition) || s.precipMm >= 0.15) {
          if (rainStart === -1) {
            rainStart = i;
            rainLabel = isPrecipCondition(s.condition) ? s.conditionCn : '小雨';
          }
          rainEnd = i;
          if (s.precipMm > peakMm) peakMm = s.precipMm;
        } else if (rainStart !== -1) {
          break;
        }
      }
      if (rainStart !== -1) {
        const startH = upcoming[rainStart].label;
        const endHourNum = (Math.floor(upcoming[rainEnd].hour) + 1) % 24;
        const endH = String(endHourNum).padStart(2, '0') + ':00';
        const mmTag = peakMm >= 0.1 ? ' · ' + peakMm.toFixed(1) + 'mm/h' : '';
        return '预报：' + startH + '–' + endH + ' 将转' + rainLabel + mmTag;
      }
    } else {
      // Currently raining/snowing -> tell when it is forecast to stop!
      for (let i = 1; i < upcoming.length; i++) {
        const s = upcoming[i];
        if (!isPrecipCondition(s.condition) && s.precipMm < 0.1) {
          return '预报：' + s.label + ' 预计转' + s.conditionCn;
        }
      }
      return '预报：未来数小时持续' + upcoming[0].conditionCn;
    }

    // Otherwise check major sky condition change or show sunrise/sunset
    for (let i = 1; i < Math.min(8, upcoming.length); i++) {
      if (upcoming[i].condition !== currentCond) {
        return '预报：' + upcoming[i].label + ' 转' + upcoming[i].conditionCn + ' · 日落 ' + formatHourClock(sunsetHour);
      }
    }
    return '未来12小时平稳 · 日出 ' + formatHourClock(sunriseHour) + ' / 日落 ' + formatHourClock(sunsetHour);
  }

  function getSnapshot() {
    const sunriseHour = state.data.sunriseHour || 6.6;
    const sunsetHour = state.data.sunsetHour || 17.2;

    // 1. Atmospheric Demo Mood Preset
    const demo = DEMO_SCENES[state.demoKey];
    if (demo) {
      return {
        cityName: state.city.name,
        condition: demo.condition,
        conditionCn: demo.conditionCn,
        tempC: demo.tempC,
        windKmh: demo.windKmh,
        humidity: demo.humidity,
        cloudCover: demo.cloudCover,
        precipMm: demo.precipMm,
        precipIntensity: demo.precipIntensity,
        hour: demo.hour,
        displayHour: demo.hour,
        sunriseHour: 6.5,
        sunsetHour: 18.0,
        isDemo: true,
        isForecastPreview: false,
        demoKey: state.demoKey,
        demoLabel: demo.label,
        isLiveData: false,
        nextChangeSummary: '当前为气象预览模式（点“实时现实”恢复逐小时实况）'
      };
    }

    const upcoming = getUpcomingHours(12);

    // 2. Specific Forecast Hour Preview (user tapped an upcoming hour pill like "03:00 小雨")
    if (state.previewSlotIndex !== null && state.data.hourly && state.data.hourly[state.previewSlotIndex]) {
      const slot = state.data.hourly[state.previewSlotIndex];
      const slotHour = parseIsoHour(slot.time) || 12;
      const intensity = precipToIntensity(slot.precipMm, slot.condition);
      const label = String(Math.floor(slotHour)).padStart(2, '0') + ':00 预报';
      return {
        cityName: state.city.name,
        condition: slot.condition,
        conditionCn: slot.conditionCn,
        tempC: Math.round(slot.tempC),
        windKmh: Math.round(slot.windKmh),
        humidity: state.data.current.humidity || 65,
        cloudCover: slot.cloudCover,
        precipMm: slot.precipMm,
        precipIntensity: intensity,
        hour: mapToSolarHour(slotHour, sunriseHour, sunsetHour),
        displayHour: slotHour,
        sunriseHour,
        sunsetHour,
        isDemo: true,
        isForecastPreview: true,
        previewSlotIndex: state.previewSlotIndex,
        demoKey: 'forecast',
        demoLabel: label,
        isLiveData: true,
        nextChangeSummary: '正在推演 ' + label + '：' + slot.conditionCn + ' ' + Math.round(slot.tempC) + '°' + (slot.precipMm > 0 ? ' · 降水 ' + slot.precipMm.toFixed(1) + 'mm/h' : '')
      };
    }

    // 3. Real-Time Live Progression (15-min live nowcast + continuous hourly interpolation!)
    const clock = getCityClock();
    const curIdx = findCurrentHourlyIndex(clock.isoHourKey);
    const curFresh = state.data.fetchedAt && (Date.now() - state.data.fetchedAt < 25 * 60 * 1000);
    const curNowcast = state.data.current;

    let condition = curNowcast.condition;
    let conditionCn = curNowcast.conditionCn;
    let tempC = curNowcast.tempC;
    let windKmh = curNowcast.windKmh;
    let cloudCover = typeof curNowcast.cloudCover === 'number' ? curNowcast.cloudCover : 35;
    let precipMm = curNowcast.precipMm || 0;
    let precipIntensity = precipToIntensity(precipMm, condition);

    if (curIdx >= 0 && state.data.hourly[curIdx]) {
      const h0 = state.data.hourly[curIdx];
      const h1 = state.data.hourly[curIdx + 1] || h0;
      const frac = clock.minuteFraction; // 0..1 progress across the current hour

      // When nowcast is fresh (<25 min), anchor start of hour to live 15-min observation;
      // otherwise progress automatically along the downloaded 48h hourly timeline!
      const baseCond = curFresh ? curNowcast.condition : h0.condition;
      const baseCondCn = curFresh ? curNowcast.conditionCn : h0.conditionCn;
      const baseTemp = curFresh ? curNowcast.tempC : h0.tempC;
      const baseWind = curFresh ? curNowcast.windKmh : h0.windKmh;
      const baseCloud = curFresh && typeof curNowcast.cloudCover === 'number' ? curNowcast.cloudCover : h0.cloudCover;
      const basePrecip = curFresh ? (curNowcast.precipMm || 0) : h0.precipMm;

      // Smoothly interpolate temperature, cloud cover & wind across the hour
      tempC = Math.round(baseTemp + (h1.tempC - baseTemp) * frac * 0.65);
      windKmh = Math.round(baseWind + (h1.windKmh - baseWind) * frac * 0.65);
      cloudCover = Math.round(baseCloud + (h1.cloudCover - baseCloud) * frac);

      const curIsPrecip = isPrecipCondition(baseCond) || basePrecip >= 0.1;
      const nextIsPrecip = isPrecipCondition(h1.condition) || h1.precipMm >= 0.1;

      if (curIsPrecip) {
        condition = isPrecipCondition(baseCond) ? baseCond : 'rain';
        conditionCn = isPrecipCondition(baseCond) ? baseCondCn : '小雨';
        precipMm = basePrecip;
        const fullIntensity = precipToIntensity(basePrecip, condition);
        // If rain stops in the next hour, gently taper off during the final 10 minutes!
        if (!nextIsPrecip && frac > 0.82) {
          const taper = 1 - ((frac - 0.82) / 0.18) * 0.65;
          precipIntensity = fullIntensity * taper;
        } else {
          precipIntensity = fullIntensity;
        }
      } else if (nextIsPrecip && frac > 0.84) {
        // Approaching rain in the final ~9 minutes before the forecasted rain hour: gentle first drops!
        const approach = (frac - 0.84) / 0.16;
        condition = isPrecipCondition(h1.condition) ? h1.condition : 'rain';
        conditionCn = '将转' + (isPrecipCondition(h1.condition) ? h1.conditionCn : '小雨');
        precipMm = h1.precipMm * approach * 0.35;
        precipIntensity = 0.18 + approach * 0.22;
      } else {
        condition = baseCond;
        conditionCn = baseCondCn;
        precipMm = 0;
        precipIntensity = 0;
      }
    }

    const nextChangeSummary = buildNextChangeSummary(upcoming, condition, sunriseHour, sunsetHour);

    return {
      cityName: state.city.name,
      condition,
      conditionCn,
      tempC: Math.round(tempC),
      windKmh: Math.round(windKmh),
      humidity: curNowcast.humidity || 60,
      cloudCover,
      precipMm,
      precipIntensity,
      // Canonical solar-mapped hour so dawn/dusk palettes track REAL sunrise & sunset!
      hour: mapToSolarHour(clock.hourFloat, sunriseHour, sunsetHour),
      // Real city wall-clock hour for placard time display
      displayHour: clock.hourFloat,
      sunriseHour,
      sunsetHour,
      isDemo: false,
      isForecastPreview: false,
      previewSlotIndex: null,
      demoKey: 'live',
      demoLabel: '实时',
      isLiveData: state.data.isLiveData,
      nextChangeSummary
    };
  }

  async function fetchWeather() {
    const { lat, lon } = state.city;
    const url =
      'https://api.open-meteo.com/v1/forecast?latitude=' +
      encodeURIComponent(lat) +
      '&longitude=' +
      encodeURIComponent(lon) +
      '&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,precipitation,cloud_cover' +
      '&hourly=temperature_2m,weather_code,precipitation,precipitation_probability,cloud_cover,wind_speed_10m' +
      '&daily=sunrise,sunset&forecast_days=2&timezone=auto';

    try {
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const json = await res.json();
      const cur = json && json.current;
      if (!cur) return;

      const curMapped = mapWmoCode(cur.weather_code);
      const hourlyList = [];
      if (json.hourly && Array.isArray(json.hourly.time)) {
        const times = json.hourly.time;
        for (let i = 0; i < times.length; i++) {
          const code = json.hourly.weather_code[i];
          const mapped = mapWmoCode(code);
          hourlyList.push({
            time: times[i],
            condition: mapped.condition,
            conditionCn: mapped.label,
            tempC: Number(json.hourly.temperature_2m[i] || 0),
            precipMm: Number(json.hourly.precipitation[i] || 0),
            precipProb: Number((json.hourly.precipitation_probability && json.hourly.precipitation_probability[i]) || 0),
            cloudCover: Number((json.hourly.cloud_cover && json.hourly.cloud_cover[i]) || 0),
            windKmh: Number((json.hourly.wind_speed_10m && json.hourly.wind_speed_10m[i]) || 8)
          });
        }
      }

      const sr = json.daily && json.daily.sunrise && json.daily.sunrise[0] ? parseIsoHour(json.daily.sunrise[0]) : 6.6;
      const ss = json.daily && json.daily.sunset && json.daily.sunset[0] ? parseIsoHour(json.daily.sunset[0]) : 17.5;

      state.data = {
        utcOffsetSeconds: typeof json.utc_offset_seconds === 'number' ? json.utc_offset_seconds : 28800,
        sunriseHour: sr || 6.6,
        sunsetHour: ss || 17.5,
        current: {
          condition: curMapped.condition,
          conditionCn: curMapped.label,
          tempC: Number(cur.temperature_2m),
          windKmh: Number(cur.wind_speed_10m || 8),
          humidity: Math.round(cur.relative_humidity_2m || 60),
          precipMm: Number(cur.precipitation || 0),
          cloudCover: Math.round(cur.cloud_cover || 0),
          timeIso: cur.time || ''
        },
        hourly: hourlyList,
        fetchedAt: Date.now(),
        isLiveData: true
      };

      try {
        localStorage.setItem(STORAGE_WEATHER_KEY, JSON.stringify(state.data));
      } catch (e) {}
      notify();
    } catch (e) {
      // Offline: continue progressing smoothly along the cached 48-hour hourly forecast!
    }
  }

  async function searchCity(query) {
    const q = (query || '').trim();
    if (!q) return [];
    const url =
      'https://geocoding-api.open-meteo.com/v1/search?name=' +
      encodeURIComponent(q) +
      '&count=5&language=zh&format=json';
    try {
      const res = await fetch(url);
      if (!res.ok) return [];
      const data = await res.json();
      if (!data || !Array.isArray(data.results)) return [];
      return data.results.map(function (r) {
        const region = r.admin1 && r.admin1 !== r.name ? ' · ' + r.admin1 : '';
        return {
          name: r.name,
          display: r.name + region + (r.country ? ' (' + r.country + ')' : ''),
          lat: r.latitude,
          lon: r.longitude
        };
      });
    } catch (e) {
      return [];
    }
  }

  function setCity(city) {
    if (!city || typeof city.lat !== 'number') return;
    state.city = { name: city.name, lat: city.lat, lon: city.lon };
    state.previewSlotIndex = null;
    try {
      localStorage.setItem(STORAGE_CITY_KEY, JSON.stringify(state.city));
    } catch (e) {}
    notify();
    fetchWeather();
  }

  function setDemoScene(key) {
    state.previewSlotIndex = null;
    state.demoKey = DEMO_SCENES[key] !== undefined ? key : 'live';
    notify();
  }

  function setForecastSlot(slotIndex) {
    state.demoKey = 'live';
    state.previewSlotIndex = typeof slotIndex === 'number' ? slotIndex : null;
    notify();
  }

  function onChange(fn) {
    state.listeners.push(fn);
  }

  function start() {
    fetchWeather();
    // Re-sync live 15-min nowcast + 48h hourly forecast every 10 minutes
    setInterval(fetchWeather, 10 * 60 * 1000);
    // Re-evaluate smooth minute-by-minute hourly progression every 30 seconds
    setInterval(notify, 30 * 1000);
  }

  window.LF.weather = {
    PRESET_CITIES,
    DEMO_SCENES,
    getSnapshot,
    getCityNow,
    getUpcomingHours,
    setCity,
    searchCity,
    setDemoScene,
    setForecastSlot,
    fetchWeather,
    onChange,
    start
  };
})();
