(function () {
  window.LF = window.LF || {};

  // Curated mineral pigment palettes inspired by Japanese/Chinese woodblock prints
  const MUSIC_PALETTES = [
    {
      name: '北斋群青',
      bgTop: '#0E1B2A',
      bgBot: '#1B334D',
      wave1: '#152C44',
      wave2: '#234C6A',
      wave3: '#3A7491',
      foam: '#EDE6D6',
      accent: '#D89B52',
      orb: '#E5B46C'
    },
    {
      name: '朱砂暮海',
      bgTop: '#1E1419',
      bgBot: '#3A1F26',
      wave1: '#281822',
      wave2: '#4E2630',
      wave3: '#883D43',
      foam: '#F2E7D8',
      accent: '#E07A5F',
      orb: '#EC9D72'
    },
    {
      name: '石绿松烟',
      bgTop: '#0E1C1A',
      bgBot: '#1A3431',
      wave1: '#142B28',
      wave2: '#244D48',
      wave3: '#3B756A',
      foam: '#EAE6DA',
      accent: '#CBB279',
      orb: '#DFC994'
    },
    {
      name: '靛紫星潮',
      bgTop: '#141326',
      bgBot: '#252245',
      wave1: '#1C1A38',
      wave2: '#332E5E',
      wave3: '#554E8C',
      foam: '#EBE7EE',
      accent: '#D8A273',
      orb: '#EBC69E'
    },
    {
      name: '赭石古卷',
      bgTop: '#1C1713',
      bgBot: '#342921',
      wave1: '#271E18',
      wave2: '#4A372B',
      wave3: '#775942',
      foam: '#F3EBDC',
      accent: '#D49E54',
      orb: '#EAC482'
    }
  ];

  const state = {
    // Mac bridge status
    macConnected: false,
    macPlaying: false,
    macFailCount: 0,
    source: null,
    title: '',
    artist: '',
    album: '',

    // Demo music simulation (for testing without a song playing)
    demoPlaying: false,

    // Mic standalone reactivity
    micActive: false,
    micError: '',
    audioCtx: null,
    analyser: null,
    micStream: null,
    freqData: null,

    // Real-time smoothed energy values (0..1)
    bass: 0.18,
    mid: 0.15,
    treble: 0.12,
    energy: 0.16,
    palette: MUSIC_PALETTES[0],

    listeners: []
  };

  function pickPaletteForTrack(title, artist) {
    if (!title) return MUSIC_PALETTES[0];
    const h = window.LF.almanac.hashString(title + '|' + (artist || ''));
    return MUSIC_PALETTES[h % MUSIC_PALETTES.length];
  }

  function notify() {
    for (let i = 0; i < state.listeners.length; i++) {
      try {
        state.listeners[i](getTrackInfo());
      } catch (e) {}
    }
  }

  function getTrackInfo() {
    if (state.demoPlaying) {
      return {
        mode: 'demo',
        playing: true,
        macConnected: state.macConnected,
        micActive: state.micActive,
        source: '试听律动',
        title: '夜海浮光 · Ambient Nocturne',
        artist: '浮生画匣 音频演示',
        palette: MUSIC_PALETTES[0]
      };
    }
    return {
      mode: state.macPlaying ? 'mac' : state.micActive ? 'mic' : 'ambient',
      playing: state.macPlaying || state.micActive,
      macConnected: state.macConnected,
      micActive: state.micActive,
      source: state.macPlaying ? state.source : state.micActive ? '环境拾音' : '静谧潮汐',
      title: state.macPlaying ? state.title : state.micActive ? '实时拾音画布' : '无声观潮',
      artist: state.macPlaying
        ? state.artist
        : state.micActive
        ? '聆听房间里的旋律'
        : state.macConnected
        ? '已连接 Mac · 播放音乐即刻律动'
        : '独立模式 · 轻点话筒可拾音律动',
      palette: state.palette
    };
  }

  async function pollMacNowPlaying() {
    try {
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = controller ? setTimeout(function () { controller.abort(); }, 2000) : null;
      const res = await fetch('/api/now-playing', {
        cache: 'no-store',
        signal: controller ? controller.signal : undefined
      });
      if (timer) clearTimeout(timer);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();

      const changed =
        !state.macConnected ||
        state.macPlaying !== Boolean(data.playing) ||
        state.title !== (data.title || '') ||
        state.artist !== (data.artist || '');

      state.macConnected = true;
      state.macFailCount = 0;
      state.macPlaying = Boolean(data.playing);
      state.source = data.source || null;
      state.title = data.title || '';
      state.artist = data.artist || '';
      state.album = data.album || '';

      if (state.macPlaying) {
        state.palette = pickPaletteForTrack(state.title, state.artist);
      }

      if (changed) notify();
    } catch (e) {
      state.macFailCount += 1;
      if (state.macConnected) {
        state.macConnected = false;
        state.macPlaying = false;
        notify();
      }
    }

    // Back off gently when Mac server isn't reachable (standalone PWA mode)
    const delay = state.macFailCount === 0 ? 3000 : Math.min(30000, 5000 * state.macFailCount);
    setTimeout(pollMacNowPlaying, delay);
  }

  async function toggleMic() {
    if (state.micActive) {
      stopMic();
      return false;
    }
    state.micError = '';
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        state.micError = '当前浏览器不支持麦克风拾音（需 HTTPS 或本机）';
        notify();
        return false;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.82;
      source.connect(analyser);

      state.micStream = stream;
      state.audioCtx = ctx;
      state.analyser = analyser;
      state.freqData = new Uint8Array(analyser.frequencyBinCount);
      state.micActive = true;
      notify();
      return true;
    } catch (e) {
      state.micError = '未能开启拾音（局域网 HTTP 下 Safari 会限制麦克风，可用 Mac 音乐联动）';
      state.micActive = false;
      notify();
      return false;
    }
  }

  function stopMic() {
    try {
      if (state.micStream) {
        const tracks = state.micStream.getTracks();
        for (let i = 0; i < tracks.length; i++) tracks[i].stop();
      }
      if (state.audioCtx) state.audioCtx.close();
    } catch (e) {}
    state.micStream = null;
    state.audioCtx = null;
    state.analyser = null;
    state.freqData = null;
    state.micActive = false;
    notify();
  }

  function setDemoPlaying(enabled) {
    state.demoPlaying = Boolean(enabled);
    if (state.demoPlaying) {
      state.palette = MUSIC_PALETTES[Math.floor(Date.now() / 60000) % MUSIC_PALETTES.length];
    }
    notify();
  }

  function cyclePalette() {
    const idx = MUSIC_PALETTES.indexOf(state.palette);
    state.palette = MUSIC_PALETTES[(idx + 1) % MUSIC_PALETTES.length];
    notify();
  }

  // Called every animation frame with timestamp in seconds
  function sampleFrame(t) {
    let targetBass = 0.14;
    let targetMid = 0.12;
    let targetTreble = 0.10;

    if (state.micActive && state.analyser && state.freqData) {
      state.analyser.getByteFrequencyData(state.freqData);
      const len = state.freqData.length;
      let b = 0, m = 0, tr = 0;
      const bEnd = Math.max(2, Math.floor(len * 0.15));
      const mEnd = Math.max(6, Math.floor(len * 0.5));
      for (let i = 0; i < len; i++) {
        const v = state.freqData[i] / 255;
        if (i < bEnd) b += v;
        else if (i < mEnd) m += v;
        else tr += v;
      }
      targetBass = Math.min(1, (b / bEnd) * 1.45);
      targetMid = Math.min(1, (m / (mEnd - bEnd)) * 1.5);
      targetTreble = Math.min(1, (tr / (len - mEnd)) * 1.6);
    } else if (state.macPlaying || state.demoPlaying) {
      // Expressive musical pulse driven by deterministic track-seeded cadence
      const seed = window.LF.almanac.hashString(state.title || 'nocturne');
      const bpm = 76 + (seed % 42); // 76 - 117 BPM
      const beatPhase = (t * (bpm / 60)) * Math.PI * 2;
      const phrase = 0.5 + 0.5 * Math.sin(t * 0.35 + (seed % 7));
      const kick = Math.pow(Math.max(0, Math.sin(beatPhase)), 4);
      const sway = 0.5 + 0.5 * Math.sin(beatPhase * 0.5 + 1.1);
      const shimmer = 0.5 + 0.5 * Math.sin(beatPhase * 2.0 + Math.cos(t * 1.7));

      targetBass = 0.25 + kick * 0.55 * (0.65 + phrase * 0.35);
      targetMid = 0.22 + sway * 0.42 * (0.6 + phrase * 0.4);
      targetTreble = 0.18 + shimmer * 0.36;
    } else {
      // Meditative ambient ocean swell
      targetBass = 0.14 + 0.10 * (0.5 + 0.5 * Math.sin(t * 0.45));
      targetMid = 0.12 + 0.08 * (0.5 + 0.5 * Math.sin(t * 0.72 + 1.2));
      targetTreble = 0.08 + 0.06 * (0.5 + 0.5 * Math.sin(t * 1.1 + 2.4));
    }

    const smooth = 0.12;
    state.bass += (targetBass - state.bass) * smooth;
    state.mid += (targetMid - state.mid) * smooth;
    state.treble += (targetTreble - state.treble) * smooth;
    state.energy = state.bass * 0.48 + state.mid * 0.34 + state.treble * 0.18;

    return {
      bass: state.bass,
      mid: state.mid,
      treble: state.treble,
      energy: state.energy,
      palette: state.palette,
      active: state.macPlaying || state.micActive || state.demoPlaying
    };
  }

  function onChange(fn) {
    state.listeners.push(fn);
  }

  function start() {
    // Skip local Mac companion API polling when hosted on static HTTPS pages (e.g. GitHub Pages)
    if (window.location && /\.github\.io$/i.test(window.location.hostname)) {
      return;
    }
    pollMacNowPlaying();
  }

  window.LF.audio = {
    MUSIC_PALETTES,
    getTrackInfo,
    getMicError: function () { return state.micError; },
    toggleMic,
    stopMic,
    setDemoPlaying,
    cyclePalette,
    sampleFrame,
    onChange,
    start
  };
})();
