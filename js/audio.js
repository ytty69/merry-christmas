/* 音频：WebAudio 实时合成 8bit 音效；背景乐播放 music 里的歌 */
(function () {
  const A = G.audio = { ctx: null, master: null, bgmBus: null, muted: false, bgmOn: false };
  const VOL = 0.6;
  const mf = A.mf = m => 440 * Math.pow(2, (m - 69) / 12);

  // 必须在用户点击/触摸时调用（iOS / 安卓禁止自动播放有声音频）
  A.unlock = function () {
    try {
      if (!A.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        A.ctx = new AC();
        A.master = A.ctx.createGain();
        A.master.gain.value = A.muted ? 0 : VOL;
        A.master.connect(A.ctx.destination);
        A.bgmBus = A.ctx.createGain();
        A.bgmBus.gain.value = 0.55;
        A.bgmBus.connect(A.master);
        A.introBus = A.ctx.createGain();   // 开场 8bit 音乐单独的音量
        A.introBus.gain.value = 1.4;
        A.introBus.connect(A.master);
        if (!DIRECT) A.ctx.createMediaElementSource(bgm).connect(A.bgmBus);
        const len = A.ctx.sampleRate;
        A.noiseBuf = A.ctx.createBuffer(1, len, A.ctx.sampleRate);
        const d = A.noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        // iOS 16.4+：让网页声音不受静音键影响
        try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
      }
      if (A.ctx.state !== 'running') {
        const p = A.ctx.resume();
        if (p && p.catch) p.catch(() => {});
        const s = A.ctx.createBufferSource();
        s.buffer = A.ctx.createBuffer(1, 1, 22050);
        s.connect(A.ctx.destination);
        s.start(0);
      }
      if (A.bgmOn) syncBgm();
    } catch (e) {
      console.warn('audio unlock failed', e);
    }
  };

  // ---------- 合成器 ----------
  function tone(o) {
    if (!A.ctx) return;
    const c = A.ctx, dur = o.dur || 0.1, v = o.vol == null ? 0.15 : o.vol;
    const t = o.t != null ? o.t : c.currentTime + (o.at || 0);
    const osc = c.createOscillator(), g = c.createGain();
    osc.type = o.type || 'square';
    osc.frequency.setValueAtTime(o.f, t);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(o.bus || A.master);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  function noise(o) {
    if (!A.ctx) return;
    const c = A.ctx, dur = o.dur || 0.2, v = o.vol == null ? 0.3 : o.vol;
    const t = o.t != null ? o.t : c.currentTime + (o.at || 0);
    const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    src.buffer = A.noiseBuf;
    f.type = o.filter || 'lowpass';
    f.frequency.setValueAtTime(o.f || 3000, t);
    if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + dur);
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f);
    f.connect(g);
    g.connect(o.bus || A.master);
    src.start(t);
    src.stop(t + dur + 0.05);
  }

  const SFX = {
    blip() { tone({ f: 880, dur: 0.05, vol: 0.1 }); },
    start() {
      [72, 76, 79, 84].forEach((m, i) => tone({ f: mf(m), dur: 0.12, at: i * 0.08, vol: 0.13 }));
      tone({ f: mf(88), dur: 0.45, at: 0.32, vol: 0.13 });
      tone({ type: 'triangle', f: mf(48), dur: 0.6, at: 0.32, vol: 0.35 });
    },
    jump() { tone({ f: 200, f2: 800, dur: 0.18, vol: 0.13 }); },
    coin() {
      tone({ f: 988, dur: 0.08, vol: 0.12 });
      tone({ f: 1319, dur: 0.35, at: 0.08, vol: 0.12 });
    },
    love() {
      [60, 64, 67, 72, 76, 79, 84].forEach((m, i) => tone({ f: mf(m), dur: 0.1, at: i * 0.05, vol: 0.1 }));
    },
    laser() {
      tone({ type: 'sawtooth', f: 1800, f2: 120, dur: 0.28, vol: 0.1 });
      tone({ f: 1200, f2: 80, dur: 0.28, at: 0.02, vol: 0.05 });
    },
    boom() {
      noise({ dur: 0.7, f: 3000, f2: 60, vol: 0.6 });
      tone({ type: 'sine', f: 150, f2: 30, dur: 0.5, vol: 0.5 });
    },
    talk() {
      for (let i = 0; i < 3; i++) tone({ f: mf(G.pick([72, 74, 76, 79, 81])), dur: 0.05, at: i * 0.07, vol: 0.09 });
    },
    crunch() { noise({ dur: 0.06, f: 1400, vol: 0.12 }); },
    step() { noise({ dur: 0.04, f: 600, vol: 0.1 }); },
    woof() {
      tone({ f: 480, f2: 260, dur: 0.1, vol: 0.12 });
      tone({ f: 520, f2: 280, dur: 0.1, at: 0.16, vol: 0.12 });
    },
    launch() { tone({ type: 'triangle', f: 400, f2: 1200, dur: 0.45, vol: 0.05 }); },
    burst() {
      noise({ dur: 0.5, f: 2500, f2: 200, vol: 0.35 });
      tone({ type: 'sine', f: 90, f2: 40, dur: 0.3, vol: 0.3 });
      for (let i = 0; i < 4; i++) noise({ at: 0.25 + i * 0.06, dur: 0.03, f: 6000, filter: 'highpass', vol: 0.08 });
    },
    meow() {
      tone({ f: 700, f2: 520, dur: 0.18, vol: 0.07 });
      tone({ f: 540, f2: 780, dur: 0.22, at: 0.16, vol: 0.06 });
    },
    chop() {
      noise({ dur: 0.09, f: 1800, f2: 300, vol: 0.5 });
      tone({ f: 150, f2: 70, dur: 0.1, vol: 0.18 });
    },
    thud() {
      noise({ dur: 0.6, f: 900, f2: 50, vol: 0.6 });
      tone({ type: 'sine', f: 90, f2: 30, dur: 0.5, vol: 0.5 });
    },
    ding(i = 0) {
      const m = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96, 98][i % 12];
      tone({ type: 'sine', f: mf(m), dur: 0.7, vol: 0.22 });
      tone({ type: 'triangle', f: mf(m + 12), dur: 0.25, vol: 0.06 });
    },
    sparkle() {
      [84, 88, 91, 96, 100, 103].forEach((m, i) => tone({ type: 'triangle', f: mf(m), dur: 0.2, at: i * 0.04, vol: 0.12 }));
    },
    pop() {
      noise({ dur: 0.12, f: 4000, f2: 500, vol: 0.4 });
      SFX.sparkle();
    },
  };

  A.play = (name, arg) => { if (A.ctx && SFX[name]) SFX[name](arg); };
  A.pluck = f => {
    tone({ type: 'triangle', f, dur: 0.3, vol: 0.35 });
    tone({ f: f * 2, dur: 0.08, vol: 0.04 });
  };

  // ---------- 开场音乐：8bit《Jingle Bells》（进屋前播放；公有领域旋律），1 步 = 八分音符 ----------
  const E = 76, G5 = 79, C = 72, D = 74, F = 77;
  const PART_A = [[E, 2], [E, 2], [E, 4], [E, 2], [E, 2], [E, 4], [E, 2], [G5, 2], [C, 3], [D, 1], [E, 8]];
  const PART_B1 = [[F, 2], [F, 2], [F, 3], [F, 1], [F, 2], [E, 2], [E, 2], [E, 1], [E, 1], [E, 2], [D, 2], [D, 2], [E, 2], [D, 4], [G5, 4]];
  const PART_B2 = [[F, 2], [F, 2], [F, 3], [F, 1], [F, 2], [E, 2], [E, 2], [E, 1], [E, 1], [G5, 2], [G5, 2], [F, 2], [D, 2], [C, 8]];
  const CHORDS = 'CCCCFCGGCCCCFCGC';            // 每小节一个和弦
  const BASS = { C: [48, 55], F: [53, 60], G: [43, 50] };
  const LEAD = [];                               // LEAD[step] = [音高, 步数]
  let pos = 0;
  for (const [m, len] of [].concat(PART_A, PART_B1, PART_A, PART_B2)) { LEAD[pos] = [m, len]; pos += len; }
  const STEPS = pos;
  const STEP = 60 / 120 / 2;
  let timer = null, nextT = 0, step = 0;

  function playStep(i, t) {
    const bus = A.introBus;
    if (LEAD[i]) tone({ t, f: mf(LEAD[i][0]), dur: STEP * LEAD[i][1] * 0.85, vol: 0.1, bus });
    if (i % 2 === 0) tone({ t, type: 'triangle', f: mf(BASS[CHORDS[i >> 3]][(i >> 1) % 2]), dur: STEP * 1.6, vol: 0.28, bus });
    noise({ t, dur: 0.03, f: 8000, filter: 'highpass', vol: i % 2 ? 0.1 : 0.05, bus });   // 雪橇铃
    if (i % 4 === 0) tone({ t, type: 'sine', f: 160, f2: 40, dur: 0.12, vol: 0.4, bus });
  }

  function schedule() {
    while (nextT < A.ctx.currentTime + 0.12) {
      playStep(step, nextT);
      nextT += STEP;
      step = (step + 1) % STEPS;
    }
  }

  A.startIntroBgm = () => {
    if (!A.ctx || timer) return;
    nextT = A.ctx.currentTime + 0.06;
    step = 0;
    timer = setInterval(schedule, 25);
    schedule();
  };
  A.stopIntroBgm = () => {
    clearInterval(timer);
    timer = null;
  };

  // ---------- 「我们的家」的背景乐：循环播放 music 文件夹里的歌，换歌改这里的文件名 ----------
  const BGM_URL = 'music/圣诞.mp3';
  const bgm = new Audio(encodeURI(BGM_URL));
  bgm.loop = true;
  bgm.preload = 'auto';
  bgm.addEventListener('error', () => console.warn('背景乐加载失败', BGM_URL));
  // 双击打开（file://）时浏览器不允许把文件接进 WebAudio，改为直接播放
  const DIRECT = location.protocol === 'file:';

  function syncBgm() {
    if (DIRECT) { bgm.volume = VOL * 0.55; bgm.muted = A.muted; }
    if (A.bgmOn && !document.hidden) {
      if (!bgm.paused) return;
      const p = bgm.play();
      if (p && p.catch) p.catch(() => {});   // 被浏览器拦下时，下次触摸会再试（见 A.unlock）
    } else bgm.pause();
  }
  A.startBgm = () => {
    if (!A.ctx) return;
    A.stopIntroBgm();
    A.bgmOn = true;
    syncBgm();
  };
  A.stopBgm = () => {
    A.bgmOn = false;
    syncBgm();
  };
  A.toggleBgm = () => (A.bgmOn ? A.stopBgm() : A.startBgm());

  // ---------- 音频文件 ----------
  const bufs = {};
  function load(url) {
    if (!bufs[url]) {
      bufs[url] = fetch(url)
        .then(r => r.arrayBuffer())
        .then(ab => new Promise((res, rej) => A.ctx.decodeAudioData(ab, res, rej)))
        .catch(e => { delete bufs[url]; console.warn('音频加载失败', url, e); });
    }
    return bufs[url];
  }
  A.preload = url => { if (A.ctx) load(url); };

  A.playFile = (url, vol = 1) => {
    if (!A.ctx) return;
    load(url).then(buf => {
      if (!buf) return;
      const s = A.ctx.createBufferSource(), g = A.ctx.createGain();
      s.buffer = buf;
      g.gain.value = vol;
      s.connect(g);
      g.connect(A.master);
      s.start();
    });
  };

  A.setMuted = m => {
    A.muted = m;
    if (A.ctx) A.master.gain.setValueAtTime(m ? 0 : VOL, A.ctx.currentTime);
    syncBgm();
  };

  // 切到后台时暂停声音
  document.addEventListener('visibilitychange', () => {
    syncBgm();
    if (!A.ctx) return;
    const p = document.hidden ? A.ctx.suspend() : A.ctx.resume();
    if (p && p.catch) p.catch(() => {});
  });
})();
