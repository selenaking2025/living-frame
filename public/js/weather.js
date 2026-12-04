(function () {
  window.LF = window.LF || {};

  const STORAGE_CITY_KEY = 'lf_city_v1';
  const STORAGE_WEATHER_KEY = 'lf_weather_cache_v1';

  const PRESET_CITIES = [
    { name: '上海', lat: 31.2304, lon: 121.4737 },
    { name: '北京', lat: 39.9042, lon: 116.4074 },
    { name: '杭州', lat: 30.2741, lon: 120.1551 },
    { name: '深圳', lat: 22.5431, lon: 114.0579 },
    { name: '成都', lat: 30.5728, lon: 104.0668 },
    { name: '京都', lat: 35.0116, lon: 135.7681 },
    { name: '旧金山', lat: 37.7749, lon: -122.4194 }
  ];

  // Mood presets for instant previewing (without waiting for rain or dusk outside)
  const DEMO_SCENES = {
    live: null,
    dawn_mist: { label: '晨雾微明', condition: 'fog', conditionCn: '晨雾', hour: 6.4, tempC: 11, windKmh: 6, humidity: 88 },
    clear_day: { label: '晴日清风', condition: 'clear', conditionCn: '晴朗', hour: 13.5, tempC: 22, windKmh: 10, humidity: 48 },
    golden_dusk: { label: '暮色流金', condition: 'partly_cloudy', conditionCn: '微云', hour: 17.8, tempC: 18, windKmh: 12, humidity: 58 },
    night_rain: { label: '夜雨听轩', condition: 'rain', conditionCn: '细雨', hour: 21.5, tempC: 14, windKmh: 18, humidity: 91 },
    snow_night: { label: '初雪静夜', condition: 'snow', conditionCn: '小雪', hour: 22.8, tempC: -1, windKmh: 9, humidity: 82 },
    storm_dusk: { label: '骤雨初歇', condition: 'storm', conditionCn: '雷雨', hour: 18.7, tempC: 16, windKmh: 34, humidity: 94 }
  };

  function mapWmoCode(code) {
    if (code === 0) return { condition: 'clear', label: '晴朗' };
    if (code === 1 || code === 2) return { condition: 'partly_cloudy', label: '少云' };
    if (code === 3) return { condition: 'cloudy', label: '多云' };
    if (code === 45 || code === 48) return { condition: 'fog', label: '薄雾' };
    if ((code >= 51 && code <= 57) || (code >= 61 && code <= 63) || code === 80) {
      return { condition: 'rain', label: '细雨' };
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
    live: loadCachedWeather() || {
      condition: 'partly_cloudy',
      conditionCn: '微云',
      tempC: 18,
      windKmh: 10,
      humidity: 60,
      fetchedAt: 0,
      isLiveData: false
    },
    demoKey: 'live',
    listeners: []
  };

  function notify() {
    const snap = getSnapshot();
    for (let i = 0; i < state.listeners.length; i++) {
      try {
        state.listeners[i](snap);
      } catch (e) {}
    }
  }

  function getSnapshot() {
    const now = new Date();
    const demo = DEMO_SCENES[state.demoKey];
    if (demo) {
      return {
        cityName: state.city.name,
        condition: demo.condition,
        conditionCn: demo.conditionCn,
        tempC: demo.tempC,
        windKmh: demo.windKmh,
        humidity: demo.humidity,
        hour: demo.hour,
        isDemo: true,
        demoKey: state.demoKey,
        demoLabel: demo.label,
        isLiveData: false
      };
    }

    return {
      cityName: state.city.name,
      condition: state.live.condition,
      conditionCn: state.live.conditionCn,
      tempC: state.live.tempC,
      windKmh: state.live.windKmh,
      humidity: state.live.humidity,
      hour: now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600,
      isDemo: false,
      demoKey: 'live',
      demoLabel: '实时',
      isLiveData: state.live.isLiveData
    };
  }

  async function fetchWeather() {
    const { lat, lon } = state.city;
    const url =
      'https://api.open-meteo.com/v1/forecast?latitude=' +
      encodeURIComponent(lat) +
      '&longitude=' +
      encodeURIComponent(lon) +
      '&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&timezone=auto';

    try {
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      const cur = data && data.current;
      if (!cur) return;

      const mapped = mapWmoCode(cur.weather_code);
      state.live = {
        condition: mapped.condition,
        conditionCn: mapped.label,
        tempC: Math.round(cur.temperature_2m),
        windKmh: Math.round(cur.wind_speed_10m || 8),
        humidity: Math.round(cur.relative_humidity_2m || 60),
        fetchedAt: Date.now(),
        isLiveData: true
      };
      try {
        localStorage.setItem(STORAGE_WEATHER_KEY, JSON.stringify(state.live));
      } catch (e) {}
      notify();
    } catch (e) {
      // Offline or blocked network: keep cached weather gracefully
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
    try {
      localStorage.setItem(STORAGE_CITY_KEY, JSON.stringify(state.city));
    } catch (e) {}
    notify();
    fetchWeather();
  }

  function setDemoScene(key) {
    state.demoKey = DEMO_SCENES[key] !== undefined ? key : 'live';
    notify();
  }

  function onChange(fn) {
    state.listeners.push(fn);
  }

  function start() {
    fetchWeather();
    // Refresh live weather every 20 minutes
    setInterval(fetchWeather, 20 * 60 * 1000);
  }

  window.LF.weather = {
    PRESET_CITIES,
    DEMO_SCENES,
    getSnapshot,
    setCity,
    searchCity,
    setDemoScene,
    fetchWeather,
    onChange,
    start
  };
})();
