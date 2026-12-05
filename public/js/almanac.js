(function () {
  window.LF = window.LF || {};

  // Deterministic PRNG (Mulberry32)
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hashString(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  // Moon phase: 0 = new, 0.25 = first quarter, 0.5 = full, 0.75 = last quarter
  function getMoonPhase(date) {
    const knownNewMoon = Date.UTC(2000, 0, 6, 18, 14, 0);
    const synodicMonth = 29.53058867;
    const daysSince = (date.getTime() - knownNewMoon) / 86400000;
    let cycle = (daysSince % synodicMonth) / synodicMonth;
    if (cycle < 0) cycle += 1;

    const illumination = Math.round((1 - Math.cos(cycle * Math.PI * 2)) * 50);
    let name = '望月';
    if (cycle < 0.03 || cycle >= 0.97) name = '新月';
    else if (cycle < 0.22) name = '蛾眉月';
    else if (cycle < 0.28) name = '上弦月';
    else if (cycle < 0.47) name = '盈凸月';
    else if (cycle < 0.53) name = '望月';
    else if (cycle < 0.72) name = '亏凸月';
    else if (cycle < 0.78) name = '下弦月';
    else name = '残月';

    return { phase: cycle, illumination, name };
  }

  // 24 Solar Terms via solar ecliptic longitude approximation
  const SOLAR_TERMS = [
    { name: '小寒', en: 'Minor Cold', deg: 285 },
    { name: '大寒', en: 'Major Cold', deg: 300 },
    { name: '立春', en: 'Start of Spring', deg: 315 },
    { name: '雨水', en: 'Rain Water', deg: 330 },
    { name: '惊蛰', en: 'Awakening', deg: 345 },
    { name: '春分', en: 'Spring Equinox', deg: 0 },
    { name: '清明', en: 'Pure Brightness', deg: 15 },
    { name: '谷雨', en: 'Grain Rain', deg: 30 },
    { name: '立夏', en: 'Start of Summer', deg: 45 },
    { name: '小满', en: 'Grain Buds', deg: 60 },
    { name: '芒种', en: 'Grain in Ear', deg: 75 },
    { name: '夏至', en: 'Summer Solstice', deg: 90 },
    { name: '小暑', en: 'Minor Heat', deg: 105 },
    { name: '大暑', en: 'Major Heat', deg: 120 },
    { name: '立秋', en: 'Start of Autumn', deg: 135 },
    { name: '处暑', en: 'End of Heat', deg: 150 },
    { name: '白露', en: 'White Dew', deg: 165 },
    { name: '秋分', en: 'Autumn Equinox', deg: 180 },
    { name: '寒露', en: 'Cold Dew', deg: 195 },
    { name: '霜降', en: 'Frost Descent', deg: 210 },
    { name: '立冬', en: 'Start of Winter', deg: 225 },
    { name: '小雪', en: 'Minor Snow', deg: 240 },
    { name: '大雪', en: 'Major Snow', deg: 255 },
    { name: '冬至', en: 'Winter Solstice', deg: 270 }
  ];

  function getSolarLongitude(date) {
    const jd = date.getTime() / 86400000 + 2440587.5;
    const n = jd - 2451545.0;
    const L = (280.460 + 0.9856474 * n) % 360;
    const g = ((357.528 + 0.9856003 * n) % 360) * (Math.PI / 180);
    let lambda = L + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g);
    lambda = ((lambda % 360) + 360) % 360;
    return lambda;
  }

  function getSolarTerm(date) {
    const lon = getSolarLongitude(date);
    // Map longitude 0..360 to index in 15-deg buckets starting from Spring Equinox (0 deg)
    const shifted = ((lon - 285) % 360 + 360) % 360;
    const idx = Math.floor(shifted / 15) % 24;
    const term = SOLAR_TERMS[idx];
    const nextTerm = SOLAR_TERMS[(idx + 1) % 24];
    const degInto = shifted - idx * 15;
    const dayInto = Math.floor(degInto / 0.9856) + 1;
    return { name: term.name, en: term.en, dayInto, nextName: nextTerm.name };
  }

  // Native Chinese lunar calendar formatting (supported on iPadOS 15+)
  const CN_DAYS = [
    '', '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
    '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
    '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十'
  ];

  function getLunarString(date) {
    try {
      const fmt = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', {
        month: 'long',
        day: 'numeric'
      });
      const parts = fmt.formatToParts(date);
      let monthStr = '';
      let dayNum = 0;
      for (let i = 0; i < parts.length; i++) {
        if (parts[i].type === 'month') monthStr = parts[i].value;
        if (parts[i].type === 'day') dayNum = parseInt(parts[i].value, 10);
      }
      if (monthStr && dayNum > 0 && dayNum <= 30) {
        return monthStr + CN_DAYS[dayNum];
      }
      return fmt.format(date);
    } catch (e) {
      return '';
    }
  }

  // Traditional twelve double-hours (时辰) with 初/正 halves and 刻 quarters
  const SHICHEN = [
    { name: '子', alias: '夜半' }, { name: '丑', alias: '鸡鸣' }, { name: '寅', alias: '平旦' },
    { name: '卯', alias: '日出' }, { name: '辰', alias: '食时' }, { name: '巳', alias: '隅中' },
    { name: '午', alias: '日中' }, { name: '未', alias: '日昳' }, { name: '申', alias: '晡时' },
    { name: '酉', alias: '日入' }, { name: '戌', alias: '黄昏' }, { name: '亥', alias: '人定' }
  ];
  const KE = ['初刻', '一刻', '二刻', '三刻'];

  function getShichen(hourFloat) {
    const h = ((hourFloat % 24) + 24) % 24;
    const idx = Math.floor(((h + 1) % 24) / 2);
    const startHour = (idx * 2 + 23) % 24;
    const intoHours = ((h - startHour) + 24) % 24;
    const half = intoHours < 1 ? '初' : '正';
    const ke = KE[Math.min(3, Math.floor((intoHours % 1) * 4))];
    return {
      index: idx,
      name: SHICHEN[idx].name,
      alias: SHICHEN[idx].alias,
      label: SHICHEN[idx].name + half + ke,
      list: SHICHEN
    };
  }

  function getGanzhiYear(date) {
    try {
      const parts = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', { year: 'numeric' }).formatToParts(date);
      for (let i = 0; i < parts.length; i++) {
        if (parts[i].type === 'yearName') return parts[i].value;
      }
    } catch (e) {}
    const stems = '甲乙丙丁戊己庚辛壬癸';
    const branches = '子丑寅卯辰巳午未申酉戌亥';
    const y = date.getFullYear() - (date.getMonth() < 1 ? 1 : 0);
    return stems[((y - 4) % 10 + 10) % 10] + branches[((y - 4) % 12 + 12) % 12];
  }

  function getDayOfYear(date) {
    const start = new Date(date.getFullYear(), 0, 0);
    const diff = date - start;
    return Math.floor(diff / 86400000);
  }

  function getDayPeriod(hour) {
    if (hour >= 5 && hour < 8) return 'dawn';
    if (hour >= 8 && hour < 16.5) return 'day';
    if (hour >= 16.5 && hour < 19.5) return 'dusk';
    return 'night';
  }

  const PERIOD_NAMES = {
    dawn: '晨光',
    day: '白昼',
    dusk: '暮色',
    night: '静夜'
  };

  // Authentic poetic lines matched to weather & atmosphere
  const VERSES = {
    rain: [
      { line: '空山新雨后，天气晚来秋。', author: '王维' },
      { line: '微雨过，小荷翻，榴花开欲然。', author: '苏轼' },
      { line: '沾衣欲湿杏花雨，吹面不寒杨柳风。', author: '志南' },
      { line: '水光潋滟晴方好，山色空蒙雨亦奇。', author: '苏轼' },
      { line: '听雨寒更彻，开门落叶深。', author: '无可' },
      { line: '夜阑卧听风吹雨，一盏孤灯照远山。', author: '浮生札记' }
    ],
    snow: [
      { line: '晚来天欲雪，能饮一杯无。', author: '白居易' },
      { line: '孤舟蓑笠翁，独钓寒江雪。', author: '柳宗元' },
      { line: '柴门闻犬吠，风雪夜归人。', author: '刘长卿' },
      { line: '雪落无声山更静，檐前微火温新茶。', author: '浮生札记' }
    ],
    fog: [
      { line: '松下问童子，言师采药去。只在此山中，云深不知处。', author: '贾岛' },
      { line: '行到水穷处，坐看云起时。', author: '王维' },
      { line: '山中何所有，岭上多白云。', author: '陶弘景' },
      { line: '远岫入轻岚，孤舟隐素烟。', author: '浮生札记' }
    ],
    dusk: [
      { line: '一道残阳铺水中，半江瑟瑟半江红。', author: '白居易' },
      { line: '落霞与孤鹜齐飞，秋水共长天一色。', author: '王勃' },
      { line: '山气日夕佳，飞鸟相与还。', author: '陶渊明' },
      { line: '薄暮千山静，灯火渐次明。', author: '浮生札记' }
    ],
    night: [
      { line: '明月松间照，清泉石上流。', author: '王维' },
      { line: '人闲桂花落，夜静春山空。', author: '王维' },
      { line: '醉后不知天在水，满船清梦压星河。', author: '唐温如' },
      { line: '星垂平野阔，月涌大江流。', author: '杜甫' },
      { line: '长夜有微光，万籁入清寂。', author: '浮生札记' }
    ],
    dawn: [
      { line: '春眠不觉晓，处处闻啼鸟。', author: '孟浩然' },
      { line: '清晨入古寺，初日照高林。', author: '常建' },
      { line: '天光初破晓，山色洗如新。', author: '浮生札记' },
      { line: '露气晨清，远峰微黛。', author: '浮生札记' }
    ],
    clear: [
      { line: '采菊东篱下，悠然见南山。', author: '陶渊明' },
      { line: '两岸青山相对出，孤帆一片日边来。', author: '李白' },
      { line: '众鸟高飞尽，孤云独去闲。', author: '李白' },
      { line: '日长睡起无情思，闲看儿童捉柳花。', author: '杨万里' },
      { line: '晴空一鹤排云上，便引诗情到碧霄。', author: '刘禹锡' }
    ],
    cloudy: [
      { line: '云淡风轻近午天，傍花随柳过前川。', author: '程颢' },
      { line: '漫卷诗书喜欲狂，且看闲云过溪桥。', author: '浮生札记' },
      { line: '风吹古木晴天雨，月照平沙夏夜霜。', author: '白居易' },
      { line: '浮云游子意，落日故人情。', author: '李白' }
    ]
  };

  function pickVerse(date, condition, hour) {
    const period = getDayPeriod(hour);
    let pool = VERSES.clear;
    if (condition === 'snow') pool = VERSES.snow;
    else if (condition === 'rain' || condition === 'heavy_rain' || condition === 'storm') pool = VERSES.rain;
    else if (condition === 'fog') pool = VERSES.fog;
    else if (period === 'night') pool = VERSES.night;
    else if (period === 'dusk') pool = VERSES.dusk;
    else if (period === 'dawn') pool = VERSES.dawn;
    else if (condition === 'cloudy' || condition === 'partly_cloudy') pool = VERSES.cloudy;

    const dateKey = date.getFullYear() + '-' + (date.getMonth() + 1) + '-' + date.getDate() + '-' + condition + '-' + period;
    const idx = hashString(dateKey) % pool.length;
    return pool[idx];
  }

  const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  const MONTHS_EN = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

  function getAlmanac(date, condition, virtualHour) {
    const hour = typeof virtualHour === 'number' ? virtualHour : date.getHours() + date.getMinutes() / 60;
    const solarTerm = getSolarTerm(date);
    const moon = getMoonPhase(date);
    const lunar = getLunarString(date);
    const dayOfYear = getDayOfYear(date);
    const period = getDayPeriod(hour);
    const verse = pickVerse(date, condition || 'clear', hour);

    return {
      year: date.getFullYear(),
      month: date.getMonth() + 1,
      day: date.getDate(),
      monthEn: MONTHS_EN[date.getMonth()],
      weekday: WEEKDAYS[date.getDay()],
      dayOfYear,
      dateKey: date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0'),
      hour,
      period,
      periodName: PERIOD_NAMES[period],
      solarTerm,
      moon,
      lunar,
      verse
    };
  }

  window.LF.almanac = {
    mulberry32,
    hashString,
    getMoonPhase,
    getSolarTerm,
    getLunarString,
    getDayOfYear,
    getDayPeriod,
    getShichen,
    getGanzhiYear,
    getAlmanac
  };
})();
