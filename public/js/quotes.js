(function () {
  window.LF = window.LF || {};

  const STORAGE_CHANNEL_KEY = 'lf_quote_channel_v1';
  const STORAGE_CUSTOM_KEY = 'lf_custom_quotes_v1';

  const CHANNELS = [
    { id: 'auto', label: '智能随画匹配' },
    { id: 'cinema', label: '电影台词' },
    { id: 'literature', label: '文学与哲学' },
    { id: 'art', label: '艺术与设计' },
    { id: 'cat', label: '猫咪哲学' },
    { id: 'science', label: '科学与宇宙' },
    { id: 'poetry', label: '古诗词' },
    { id: 'custom', label: '我的私藏' }
  ];

  // Curated bilingual & Chinese quotes tagged by atmosphere mood
  const QUOTE_BANK = {
    cinema: [
      { text: '不要温和地走进那个良夜。', en: 'Do not go gentle into that good night.', source: '《星际穿越》Interstellar, 2014', moods: ['night', 'storm', 'clear'] },
      { text: '如果世界上有奇迹，那一定藏在理解他人的努力之中。', en: 'If there is any kind of magic in this world, it must be in the attempt of understanding someone.', source: '《爱在黎明破晓前》Before Sunrise, 1995', moods: ['dawn', 'dusk', 'clear'] },
      { text: '那些消逝了的岁月，仿佛隔着一块积着灰尘的玻璃，看得到，抓不着。', en: 'He remembers those vanished years. As though looking through a dusty window pane.', source: '《花样年华》In the Mood for Love, 2000', moods: ['rain', 'dusk', 'night'] },
      { text: '开拓视野，冲破艰险，看见世界，贴近彼此，感受生活。', en: 'To see the world, things dangerous to come to, to see behind walls, to feel.', source: '《白日梦想家》The Secret Life of Walter Mitty, 2013', moods: ['clear', 'dawn', 'snow'] },
      { text: '所有这些时刻终将流逝在时光里，就像雨中的泪水。', en: 'All those moments will be lost in time, like tears in rain.', source: '《银翼杀手》Blade Runner, 1982', moods: ['rain', 'heavy_rain', 'storm', 'night'] },
      { text: '如果再也见不到你，祝你早安、午安、晚安。', en: 'In case I don\'t see ya, good afternoon, good evening, and good night.', source: '《楚门的世界》The Truman Show, 1998', moods: ['clear', 'cloudy', 'dusk'] },
      { text: '我不知道离别的滋味是这样凄凉，我不知道说声再见要这么坚强。', en: 'Once you\'ve met someone, you never really forget them.', source: '《千与千寻》Spirited Away, 2001', moods: ['dusk', 'rain', 'fog'] },
      { text: '在那个残酷的世界里，依然闪烁着微弱的文明微光。', en: 'There are still faint glimmers of civilization left in this barbaric slaughterhouse.', source: '《布达佩斯大饭店》The Grand Budapest Hotel, 2014', moods: ['snow', 'cloudy', 'dawn'] },
      { text: '人生就像一趟驶向未知的列车，窗外的光景每一秒都不会重来。', en: 'Every window on a moving train is a fleeting cinema screen.', source: '《海上钢琴师》The Legend of 1900, 1998', moods: ['fog', 'cloudy', 'night'] },
      { text: '及时采撷你的花蕾，旧时光一去不回。', en: 'Carpe diem. Seize the day, boys. Make your lives extraordinary.', source: '《死亡诗社》Dead Poets Society, 1989', moods: ['dawn', 'clear', 'snow'] }
    ],
    literature: [
      { text: '在隆冬，我终于知道，我身上有一个不可战胜的夏天。', en: 'In the midst of winter, I found there was, within me, an invincible summer.', source: '阿尔贝·加缪', moods: ['snow', 'night', 'rain'] },
      { text: '我步入丛林，因为我希望生活得有意义，汲取生活所有的精髓。', en: 'I went to the woods because I wished to live deliberately.', source: '亨利·戴维·梭罗《瓦尔登湖》', moods: ['dawn', 'clear', 'fog'] },
      { text: '从前的日色变得慢，车，马，邮件都慢。', en: 'Days passed slowly once; carriages, horses, and letters all took their time.', source: '木心', moods: ['dusk', 'cloudy', 'clear'] },
      { text: '如果你爱上一朵生长在一颗星星上的花，那么夜间看天空就感到甜蜜愉快。', en: 'If you love a flower that lives on a star, it is sweet to look at the sky at night.', source: '圣埃克苏佩里《小王子》', moods: ['night', 'clear', 'dusk'] },
      { text: '一定要爱着点什么，恰似草木对光阴的钟情。', en: 'Love something dearly, just as grass and trees cherish the passing light.', source: '汪曾祺', moods: ['clear', 'dawn', 'cloudy'] },
      { text: '我一直以为人是慢慢变老的，其实不是，人是一瞬间变老的。', en: 'I always thought people grow old little by little, yet sometimes it happens in an instant.', source: '村上春树《舞！舞！舞！》', moods: ['rain', 'heavy_rain', 'night'] },
      { text: '天堂应该是图书馆的模样。', en: 'I have always imagined that Paradise will be a kind of library.', source: '豪尔赫·路易斯·博尔赫斯', moods: ['rain', 'fog', 'cloudy'] },
      { text: '没有任何一个冬天不可逾越，没有任何一个春天不会来临。', en: 'No winter lasts forever; no spring skips its turn.', source: '罗曼·罗兰', moods: ['snow', 'storm', 'dawn'] },
      { text: '太阳，他每时每刻都是夕阳也都是旭日。', en: 'At every moment on earth, the sun is both setting and rising.', source: '史铁生《我与地坛》', moods: ['dusk', 'dawn', 'clear'] }
    ],
    art: [
      { text: '我常觉得夜晚比白昼更富有色彩。', en: 'I often think that the night is more alive and more richly colored than the day.', source: '文森特·梵高 · 致提奥的信', moods: ['night', 'dusk', 'storm'] },
      { text: '我想要画空气本身——围绕着桥、房子和船只的空气之美。', en: 'I want to paint the air in which the bridge, the house, and the boat are to be found.', source: '克劳德·莫奈', moods: ['fog', 'clear', 'dawn', 'snow'] },
      { text: '艺术长存，人生短暂；能看到多少次满月，或许只有二十次。', en: 'Ars longa, vita brevis. How many more times will you watch the full moon rise?', source: '坂本龙一', moods: ['night', 'dusk', 'cloudy'] },
      { text: '我不表达抽象，我只表达人类最基本的悲剧、狂喜与静默。', en: 'I am interested only in expressing basic human emotions—tragedy, ecstasy, doom.', source: '马克·罗斯科', moods: ['dusk', 'rain', 'storm', 'night'] },
      { text: '我所渴望的，不过是在墙面上画出一缕阳光。', en: 'All I ever wanted to do was paint sunlight on the side of a house.', source: '爱德华·霍珀', moods: ['clear', 'dawn', 'dusk'] },
      { text: '空不是一无所有，而是容纳万物可能性的容器。', en: 'Emptiness is not nothingness; it is a vessel holding infinite possibility.', source: '原研哉《白》', moods: ['snow', 'fog', 'clear'] },
      { text: '建筑的一半依赖于思维，另一半则源自光线与静谧的呼吸。', en: 'Light gives objects existence; shadow gives them depth.', source: '安藤忠雄', moods: ['dawn', 'cloudy', 'rain'] }
    ],
    cat: [
      { text: '世界很大，但今天窗台上的阳光刚好够烤暖我的肚皮。', en: 'The world is vast, yet this patch of windowsill sun is just the right size.', source: '窗边猫日记', moods: ['clear', 'dawn'] },
      { text: '外面下雨了，这正是缩成一条面包、合法虚度光阴的好理由。', en: 'It is raining outside—an impeccable excuse to curl into a loaf and do nothing.', source: '窗边猫日记', moods: ['rain', 'heavy_rain', 'storm'] },
      { text: '人类总在追赶时间，而猫只是安静地坐在时间里面。', en: 'Humans chase time; cats simply sit inside it.', source: '猫咪哲学札记', moods: ['cloudy', 'fog', 'dusk'] },
      { text: '夜深了，屋里的人都睡了，现在轮到猫来值班看月亮。', en: 'Night has fallen. While the house sleeps, the cat takes the moon watch.', source: '窗边猫日记', moods: ['night', 'snow'] },
      { text: '吾辈乃猫，尚无名字；但这一方暖席，确确实实属于吾辈。', en: 'I am a cat. As yet I have no name, though this warm sunlit ledge is undeniably mine.', source: '致敬 夏目漱石《我是猫》', moods: ['clear', 'dusk', 'dawn'] },
      { text: '如果今天感到疲惫，不妨学猫：伸个长长的懒腰，然后把烦恼忘掉。', en: 'When weary, borrow a cat\'s wisdom: stretch deeply, blink slowly, and forget.', source: '猫咪哲学札记', moods: ['rain', 'cloudy', 'night', 'snow'] },
      { text: '每只猫都深信，屋檐下的微风和玻璃上的雨滴，都是专程来陪它解闷的。', en: 'Every cat knows raindrops racing down glass are a private performance.', source: '窗边猫日记', moods: ['rain', 'fog', 'dusk'] }
    ],
    science: [
      { text: '再看一眼那个小点，就在这里，那是我们的家园，是我们的一切。', en: 'Look again at that dot. That\'s here. That\'s home. That\'s us.', source: '卡尔·萨根《暗淡蓝点》', moods: ['night', 'clear', 'dawn'] },
      { text: '我们体内的氮、钙与铁，都诞生于早已坍缩的远古恒星。', en: 'The cosmos is within us. We are made of star-stuff.', source: '卡尔·萨根', moods: ['night', 'dusk', 'storm'] },
      { text: '欣赏一朵花的美，科学知识只会增添它的神秘与惊叹，而绝不会减损分毫。', en: 'Science knowledge only adds to the excitement, the mystery and the awe of a flower.', source: '理查德·费曼', moods: ['clear', 'dawn', 'cloudy'] },
      { text: '生活中没有什么可怕的东西，只有需要去理解的东西。', en: 'Nothing in life is to be feared, it is only to be understood.', source: '玛丽·居里', moods: ['fog', 'rain', 'snow'] },
      { text: '我们所能体验到的最美妙的情感，便是对宇宙奥秘的敬畏。', en: 'The most beautiful thing we can experience is the mysterious.', source: '阿尔伯特·爱因斯坦', moods: ['night', 'fog', 'dusk'] }
    ]
  };

  function loadChannel() {
    try {
      const v = localStorage.getItem(STORAGE_CHANNEL_KEY);
      if (v) return v;
    } catch (e) {}
    return 'auto';
  }

  function loadCustomQuotes() {
    try {
      const raw = localStorage.getItem(STORAGE_CUSTOM_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {}
    return [];
  }

  const state = {
    channel: loadChannel(),
    customQuotes: loadCustomQuotes(),
    manualOffset: 0,
    listeners: []
  };

  function notify() {
    for (let i = 0; i < state.listeners.length; i++) {
      try { state.listeners[i](state.channel); } catch (e) {}
    }
  }

  function setChannel(ch) {
    state.channel = ch || 'auto';
    state.manualOffset = 0;
    try { localStorage.setItem(STORAGE_CHANNEL_KEY, state.channel); } catch (e) {}
    notify();
  }

  function nextQuote() {
    state.manualOffset += 1;
    notify();
  }

  function addCustomQuote(text, source) {
    const cleanText = (text || '').trim();
    if (!cleanText) return false;
    const cleanSource = (source || '').trim() || '私人札记';
    state.customQuotes.unshift({ text: cleanText, en: '', source: cleanSource, moods: ['all'] });
    if (state.customQuotes.length > 30) state.customQuotes.length = 30;
    try { localStorage.setItem(STORAGE_CUSTOM_KEY, JSON.stringify(state.customQuotes)); } catch (e) {}
    state.channel = 'custom';
    state.manualOffset = 0;
    try { localStorage.setItem(STORAGE_CHANNEL_KEY, 'custom'); } catch (e) {}
    notify();
    return true;
  }

  function clearCustomQuotes() {
    state.customQuotes = [];
    try { localStorage.removeItem(STORAGE_CUSTOM_KEY); } catch (e) {}
    if (state.channel === 'custom') setChannel('auto');
    else notify();
  }

  function resolveChannelForWork(workId) {
    if (state.channel !== 'auto') return state.channel;
    if (workId === 'cinema') return 'cinema';
    if (workId === 'cat') return 'cat';
    if (workId === 'masterpiece') return 'art';
    if (workId === 'daily') return 'literature';
    if (workId === 'music') return 'art';
    return 'poetry';
  }

  function getQuote(options) {
    const opts = options || {};
    const workId = opts.workId || 'daily';
    const condition = opts.condition || 'clear';
    const hour = typeof opts.hour === 'number' ? opts.hour : new Date().getHours();
    const dateKey = opts.dateKey || '2026-01-01';
    const almanacVerse = opts.almanacVerse;
    const forceChannel = opts.forceChannel;

    const channel = forceChannel || resolveChannelForWork(workId);

    // Custom personal quotes channel
    if (channel === 'custom' && state.customQuotes.length > 0) {
      const idx = (window.LF.almanac.hashString(dateKey + '-custom') + state.manualOffset) % state.customQuotes.length;
      return state.customQuotes[idx];
    }

    // Classical Chinese poetry fallback (uses almanac's weather-matched verse)
    if (channel === 'poetry' || !QUOTE_BANK[channel]) {
      if (almanacVerse) {
        return { text: almanacVerse.line, en: '', source: almanacVerse.author };
      }
      const list = QUOTE_BANK.literature;
      return list[0];
    }

    const pool = QUOTE_BANK[channel];
    const period = window.LF.almanac.getDayPeriod(hour);
    const matching = pool.filter(function (q) {
      return q.moods.indexOf(condition) !== -1 || q.moods.indexOf(period) !== -1;
    });
    const candidates = matching.length > 0 ? matching : pool;
    const seed = window.LF.almanac.hashString(dateKey + '-' + channel + '-' + condition + '-' + period);
    const idx = (seed + state.manualOffset) % candidates.length;
    return candidates[idx];
  }

  function onChange(fn) {
    state.listeners.push(fn);
  }

  window.LF.quotes = {
    CHANNELS,
    getChannel: function () { return state.channel; },
    getCustomQuotes: function () { return state.customQuotes; },
    setChannel,
    nextQuote,
    addCustomQuote,
    clearCustomQuotes,
    getQuote,
    onChange
  };
})();
