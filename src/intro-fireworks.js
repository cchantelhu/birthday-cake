/**
 * Birthday intro gate — Sparkle-style fireworks + star-particle pact.
 * Audio: CC0 sample launch whistle → boom (synth fallback). See assets/sfx/CREDITS.txt.
 * Sequence (intro-only; cake stays v3) — all transitions smooth:
 *   1) short fireworks shoot up
 *   2) leftover stars = exact cake diamond sparkle shine (no shake/jitter)
 *   3) stars form each pact line in turn (closing bigger), then formwork-nebula Milky Way
 *   4) spiral keeps turning, arms curl inward; outer stars settle bottom tier→up;
 *      real cake prepped behind gate; reveal after first full frame; controls last
 * Cake scene stays on birthday-cake-v3 baseline (?v=116 scripts).
 */
(function () {
  function boot() {
    const FADE_MS = 1400;
    const TOTAL_MS = 5600; // short fireworks show
    const LINGER_MS = 1100;
    const WORD_MORPH_MS = 1600;
    const WORD_HOLD_MS = 1100;
    const NEBULA_MS = 3200; // form arms, then continuous spiral phase
    const SPIRAL_CURL_MS = 4200;
    const SETTLE_DELAY_MS = 900; // keep turning before settle sweep
    const SETTLE_MS = 6200;
    // Cap stars so post-fireworks morph + diamond draw never main-thread freezes.
    const MAX_SKY = 720;
    // Hard handoff if the star story stalls (keeps #intro-gate from blocking cake gestures).
    const HANDOFF_WATCHDOG_MS = 70000;
    // Match birthday-cake-v3 particle cake + camera (R3F Canvas).
    const CAKE_LA = 10.2;
    const CAKE_PP = 7.6;
    const CAKE_GROUP_Y = -Math.PI / 4;
    const CAKE_CAM = { x: 23.6, y: 16.9, z: 31.8, fov: 38, tx: 0, ty: 0.8, tz: 0 };
    const CAKE_COLORS = { primary: "#ffd98a", secondary: "#ffce7a", accent: "#fff7e6", ice: "#ffe6b0" };
    const SFX_BASE = "./assets/sfx/";
    const SFX_WHISTLE = SFX_BASE + "whistle.mp3";
    const SFX_BOOMS = [
      SFX_BASE + "boom-0.mp3",
      SFX_BASE + "boom-1.mp3",
      SFX_BASE + "boom-2.mp3",
      SFX_BASE + "boom-3.mp3",
      SFX_BASE + "boom-sp.mp3",
    ];

    // Pact lines written by star particles (closing bigger).
    const LINES = [
      { text: "I made a little pact with the universe.", scale: 1 },
      { text: "It lent me every star in the sky", scale: 1 },
      { text: "so I could wish you a happy birthday.", scale: 1 },
      { text: "May they all shine for you tonight.", scale: 1.38 },
    ];

    // Cake scripts pinned to birthday-cake-v3 / post-PR#48 cache tags.
    const CAKE_SCRIPTS = [
      "./src/wish-frames.js?v=116",
      "./assets/index-CZPyPNxJ.js?v=116",
      "./src/wish-layer.js?v=116",
    ];

    /** Variants requested for the intro (Sparkle FIREWORK_VARIANTS subset + spellings). */
    const VARIANTS = [
      "chrysanthemum",
      "willow",
      "ring",
      "crackle",
      "crossette",
      "saturn",
      "dahlia", // user spelled "dahila"
      "brocade",
      "strobe",
      "heart",
      "spiral",
      "flower",
      "concentric",
    ];

    const EXPLOSION_CONFIGS = {
      peony: {
        particleCount: [50, 70],
        speed: [2, 10],
        friction: 0.96,
        gravity: 0.8,
        decay: [0.012, 0.025],
        trailMemory: 3,
        hueVariation: 30,
        brightness: [50, 80],
        lineWidthScale: 0.8,
        shape: "circle",
        sparkle: false,
        strobe: false,
        spread3d: true,
      },
      chrysanthemum: {
        particleCount: [80, 120],
        speed: [3, 12],
        friction: 0.975,
        gravity: 0.5,
        decay: [0.006, 0.012],
        trailMemory: 6,
        hueVariation: 20,
        brightness: [55, 85],
        lineWidthScale: 0.5,
        shape: "line",
        sparkle: true,
        strobe: false,
        spread3d: true,
      },
      willow: {
        particleCount: [50, 70],
        speed: [3, 10],
        friction: 0.988,
        gravity: 1.5,
        decay: [0.004, 0.008],
        trailMemory: 10,
        hueVariation: 15,
        brightness: [60, 90],
        lineWidthScale: 0.4,
        shape: "line",
        sparkle: false,
        strobe: false,
        spread3d: false,
      },
      ring: {
        particleCount: [40, 60],
        speed: [6, 8],
        friction: 0.96,
        gravity: 0.4,
        decay: [0.012, 0.022],
        trailMemory: 4,
        hueVariation: 10,
        brightness: [55, 80],
        lineWidthScale: 0.7,
        shape: "diamond",
        sparkle: false,
        strobe: false,
        spread3d: false,
      },
      crackle: {
        particleCount: [40, 55],
        speed: [2, 8],
        friction: 0.955,
        gravity: 0.8,
        decay: [0.012, 0.025],
        trailMemory: 2,
        hueVariation: 25,
        brightness: [60, 90],
        lineWidthScale: 0.6,
        shape: "star",
        sparkle: false,
        strobe: false,
        spread3d: true,
      },
      crossette: {
        particleCount: [16, 20],
        speed: [5, 9],
        friction: 0.965,
        gravity: 0.6,
        decay: [0.006, 0.014],
        trailMemory: 4,
        hueVariation: 15,
        brightness: [55, 85],
        lineWidthScale: 0.7,
        shape: "circle",
        sparkle: false,
        strobe: false,
        spread3d: true,
      },
      dahlia: {
        particleCount: [48, 80],
        speed: [3, 9],
        friction: 0.965,
        gravity: 0.7,
        decay: [0.01, 0.02],
        trailMemory: 4,
        hueVariation: 5,
        brightness: [55, 85],
        lineWidthScale: 0.7,
        shape: "circle",
        sparkle: false,
        strobe: false,
        spread3d: true,
      },
      brocade: {
        particleCount: [60, 80],
        speed: [3, 9],
        friction: 0.98,
        gravity: 1.3,
        decay: [0.004, 0.01],
        trailMemory: 10,
        hueVariation: 10,
        brightness: [60, 90],
        lineWidthScale: 0.4,
        shape: "line",
        sparkle: true,
        strobe: false,
        spread3d: false,
      },
      strobe: {
        particleCount: [40, 55],
        speed: [2, 8],
        friction: 0.96,
        gravity: 0.7,
        decay: [0.01, 0.02],
        trailMemory: 2,
        hueVariation: 10,
        brightness: [75, 95],
        lineWidthScale: 0.6,
        shape: "circle",
        sparkle: false,
        strobe: true,
        spread3d: true,
      },
      heart: {
        particleCount: [60, 80],
        speed: [3, 5],
        friction: 0.965,
        gravity: 0.3,
        decay: [0.008, 0.016],
        trailMemory: 4,
        hueVariation: 15,
        brightness: [55, 85],
        lineWidthScale: 0.7,
        shape: "circle",
        sparkle: false,
        strobe: false,
        spread3d: false,
      },
      spiral: {
        particleCount: [45, 60],
        speed: [2, 10],
        friction: 0.97,
        gravity: 0.4,
        decay: [0.008, 0.016],
        trailMemory: 5,
        hueVariation: 10,
        brightness: [55, 85],
        lineWidthScale: 0.6,
        shape: "circle",
        sparkle: false,
        strobe: false,
        spread3d: false,
      },
      flower: {
        particleCount: [70, 90],
        speed: [3, 7],
        friction: 0.965,
        gravity: 0.3,
        decay: [0.008, 0.016],
        trailMemory: 4,
        hueVariation: 20,
        brightness: [55, 85],
        lineWidthScale: 0.7,
        shape: "circle",
        sparkle: false,
        strobe: false,
        spread3d: false,
      },
    };

    const PERSPECTIVE = 800;
    const BASE_SIZE = 5.4;
    const SCALE = 1.15;

    const root = document.createElement("div");
    root.id = "intro-gate";
    root.setAttribute("aria-hidden", "false");
    root.style.cssText =
      "position:fixed;inset:0;z-index:1000;background:#070b18;transition:background 0.8s ease,opacity 1.2s ease-out;opacity:1;";

    const canvas = document.createElement("canvas");
    canvas.className = "intro-canvas";
    canvas.style.cssText =
      "position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:manipulation;";
    root.appendChild(canvas);

    // Hide birthday HUD/controls while cake warms under the gate; reveal last.
    const handoffStyle = document.createElement("style");
    handoffStyle.id = "intro-handoff-style";
    handoffStyle.textContent =
      "html.intro-cake-warming #root button," +
      "html.intro-cake-warming #root .absolute.pointer-events-none," +
      "html.intro-cake-warming #root [class*='z-10']," +
      "html.intro-cake-warming .island-accent{" +
      "opacity:0!important;visibility:hidden!important;pointer-events:none!important;}" +
      "html.intro-cake-ready #root button," +
      "html.intro-cake-ready #root .absolute.pointer-events-none," +
      "html.intro-cake-ready #root [class*='z-10']," +
      "html.intro-cake-ready .island-accent{" +
      "visibility:visible!important;pointer-events:auto!important;" +
      "transition:opacity 1.15s ease!important;}";
    document.head.appendChild(handoffStyle);

    const veil = document.createElement("div");
    veil.style.cssText =
      "position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 42%, transparent 40%, rgba(4,6,14,0.68) 100%);";
    root.appendChild(veil);

    // No DOM pact text / no "click anywhere" hint — words are written by star particles only.
    const skip = document.createElement("button");
    skip.type = "button";
    skip.textContent = "Skip ›";
    skip.style.cssText =
      "position:absolute;top:1rem;right:1rem;z-index:10;padding:0.4rem 0.9rem;border-radius:999px;border:1px solid rgba(253,230,138,0.25);background:rgba(0,0,0,0.5);color:rgba(253,230,138,0.8);font-size:12px;letter-spacing:0.2em;font-family:'Noto Serif SC',serif;cursor:pointer;backdrop-filter:blur(8px);";
    root.appendChild(skip);

    document.body.appendChild(root);

    // alpha:true so we can punch through to the real cake warming underneath.
    const ctx = canvas.getContext("2d", { alpha: true });
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W = 0;
    let H = 0;
    let dpr = 1;
    let alive = true;
    let finished = false;
    let enterArmed = false; // first gesture unlocks audio only
    let phase = "show"; // show | linger | words | nebula | spiral | leaving
    let raf = 0;
    let spawnAcc = 0;
    let rockets = [];
    let particles = [];
    let sparks = [];
    let skyStars = []; // leftover firework sparkles — sole actors through words → nebula → cake
    let phaseStart = 0;
    let wordIndex = 0;
    let wordSub = "morph"; // morph | hold
    let wordsStarted = false;
    let midHarvestDone = false;
    let handoffWatch = 0;
    let cakeScriptsInjected = false;
    let cakeReady = false;
    let cakeReadyFrames = 0;
    let veilAlpha = 1;
    let variantCursor = 0;
    const glyphCanvas = document.createElement("canvas");
    const glyphCtx = glyphCanvas.getContext("2d", { willReadFrequently: true });
    // Warm fonts during fireworks so word sampling never blocks the phase machine.
    try {
      if (document.fonts && document.fonts.load) {
        document.fonts.load('italic 500 40px "Playfair Display"').catch(() => {});
      }
    } catch (_) {}

    function between(a, b) {
      return a + Math.random() * (b - a);
    }

    function nextVariant() {
      const v = VARIANTS[variantCursor % VARIANTS.length];
      variantCursor += 1;
      // shuffle every full pass for variety
      if (variantCursor % VARIANTS.length === 0) {
        for (let i = VARIANTS.length - 1; i > 0; i--) {
          const j = (Math.random() * (i + 1)) | 0;
          const tmp = VARIANTS[i];
          VARIANTS[i] = VARIANTS[j];
          VARIANTS[j] = tmp;
        }
      }
      return v;
    }

    // ——— Web Audio: CC0 sample whistle→boom, synth fallback ———
    let audioCtx = null;
    let masterGain = null;
    let audioUnlocked = false;
    let activeWhistles = 0;
    const MAX_WHISTLES = 5;
    let sharedNoise = null;
    let whistleBuf = null;
    let boomBufs = [];
    let sfxLoading = false;

    function ensureAudio() {
      if (audioCtx) return audioCtx;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = 0.38;
      masterGain.connect(audioCtx.destination);
      // Long looping noise buffer reused for synth whistle & short boom crack
      const len = audioCtx.sampleRate * 2;
      sharedNoise = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      const data = sharedNoise.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      return audioCtx;
    }

    function decodeSfx(url) {
      return fetch(url)
        .then((r) => {
          if (!r.ok) throw new Error("sfx " + url);
          return r.arrayBuffer();
        })
        .then((ab) => audioCtx.decodeAudioData(ab.slice(0)));
    }

    function preloadSfx() {
      if (!ensureAudio() || sfxLoading || (whistleBuf && boomBufs.length)) return;
      sfxLoading = true;
      decodeSfx(SFX_WHISTLE)
        .then((buf) => {
          whistleBuf = buf;
        })
        .catch(() => {})
        .then(() =>
          Promise.all(
            SFX_BOOMS.map((u) =>
              decodeSfx(u)
                .then((b) => b)
                .catch(() => null)
            )
          )
        )
        .then((bufs) => {
          boomBufs = (bufs || []).filter(Boolean);
          sfxLoading = false;
        })
        .catch(() => {
          sfxLoading = false;
        });
    }

    function unlockAudio() {
      const ac = ensureAudio();
      if (!ac) return;
      if (ac.state === "suspended") ac.resume().catch(() => {});
      audioUnlocked = true;
      preloadSfx();
    }

    function playBuffer(buf, gainValue, rate) {
      if (!buf || !audioCtx || !masterGain) return null;
      const ac = audioCtx;
      const src = ac.createBufferSource();
      src.buffer = buf;
      if (rate) src.playbackRate.value = rate;
      const g = ac.createGain();
      g.gain.value = gainValue;
      src.connect(g);
      g.connect(masterGain);
      src.start();
      return { src, g };
    }

    /** Synth rising bandpass-noise rocket whistle (fallback). */
    function startSynthWhistle() {
      if (!audioUnlocked || !ensureAudio()) return null;
      if (activeWhistles >= MAX_WHISTLES) return null;
      const ac = audioCtx;
      const t0 = ac.currentTime;
      const rise = between(0.55, 0.95);

      const src = ac.createBufferSource();
      src.buffer = sharedNoise;
      src.loop = true;

      const bp = ac.createBiquadFilter();
      bp.type = "bandpass";
      bp.Q.value = 14;
      const f0 = between(700, 1100);
      const f1 = between(2200, 3400);
      bp.frequency.setValueAtTime(f0, t0);
      bp.frequency.exponentialRampToValueAtTime(f1, t0 + rise);

      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.14, t0 + 0.08);
      g.gain.setValueAtTime(0.14, t0 + rise);

      const whoosh = ac.createBufferSource();
      whoosh.buffer = sharedNoise;
      whoosh.loop = true;
      const lp = ac.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(380, t0);
      lp.frequency.exponentialRampToValueAtTime(160, t0 + rise);
      const wg = ac.createGain();
      wg.gain.setValueAtTime(0.0001, t0);
      wg.gain.exponentialRampToValueAtTime(0.06, t0 + 0.05);
      wg.gain.setValueAtTime(0.05, t0 + rise);

      src.connect(bp);
      bp.connect(g);
      g.connect(masterGain);
      whoosh.connect(lp);
      lp.connect(wg);
      wg.connect(masterGain);

      src.start(t0);
      whoosh.start(t0);
      activeWhistles += 1;

      let stopped = false;
      return {
        stop() {
          if (stopped) return;
          stopped = true;
          activeWhistles = Math.max(0, activeWhistles - 1);
          const t = ac.currentTime;
          try {
            g.gain.cancelScheduledValues(t);
            g.gain.setValueAtTime(Math.max(g.gain.value, 0.0001), t);
            g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
            wg.gain.cancelScheduledValues(t);
            wg.gain.setValueAtTime(Math.max(wg.gain.value, 0.0001), t);
            wg.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
            src.stop(t + 0.06);
            whoosh.stop(t + 0.06);
          } catch (_) {}
        },
      };
    }

    /** Launch whistle: CC0 sample preferred, synth fallback. */
    function startLaunchWhistle() {
      if (!audioUnlocked || !ensureAudio()) return null;
      if (activeWhistles >= MAX_WHISTLES) return null;
      if (whistleBuf) {
        const ac = audioCtx;
        const rate = between(0.92, 1.08);
        const voice = playBuffer(whistleBuf, between(0.42, 0.58), rate);
        if (!voice) return startSynthWhistle();
        activeWhistles += 1;
        let stopped = false;
        return {
          stop() {
            if (stopped) return;
            stopped = true;
            activeWhistles = Math.max(0, activeWhistles - 1);
            const t = ac.currentTime;
            try {
              voice.g.gain.cancelScheduledValues(t);
              voice.g.gain.setValueAtTime(Math.max(voice.g.gain.value, 0.0001), t);
              voice.g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
              voice.src.stop(t + 0.07);
            } catch (_) {}
          },
        };
      }
      return startSynthWhistle();
    }

    /** Synth boom fallback (thump + crack). */
    function playSynthBoom(kind) {
      if (!audioUnlocked || !ensureAudio()) return;
      const ac = audioCtx;
      const t0 = ac.currentTime;

      const thump = ac.createOscillator();
      const tg = ac.createGain();
      thump.type = "sine";
      thump.frequency.setValueAtTime(between(95, 130), t0);
      thump.frequency.exponentialRampToValueAtTime(between(32, 48), t0 + 0.28);
      tg.gain.setValueAtTime(0.0001, t0);
      tg.gain.exponentialRampToValueAtTime(0.42, t0 + 0.008);
      tg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.38);
      thump.connect(tg);
      tg.connect(masterGain);
      thump.start(t0);
      thump.stop(t0 + 0.4);

      const crack = ac.createBufferSource();
      crack.buffer = sharedNoise;
      const cf = ac.createBiquadFilter();
      cf.type = "bandpass";
      cf.Q.value = 1.2;
      cf.frequency.setValueAtTime(between(900, 1600), t0);
      cf.frequency.exponentialRampToValueAtTime(between(180, 320), t0 + 0.18);
      const cg = ac.createGain();
      const crackPeak = kind === "heart" || kind === "flower" ? 0.22 : 0.32;
      cg.gain.setValueAtTime(0.0001, t0);
      cg.gain.exponentialRampToValueAtTime(crackPeak, t0 + 0.006);
      cg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);
      crack.connect(cf);
      cf.connect(cg);
      cg.connect(masterGain);
      crack.start(t0);
      crack.stop(t0 + 0.24);

      const snap = ac.createBufferSource();
      snap.buffer = sharedNoise;
      const sf = ac.createBiquadFilter();
      sf.type = "highpass";
      sf.frequency.value = 2800;
      const sg = ac.createGain();
      sg.gain.setValueAtTime(0.0001, t0);
      sg.gain.exponentialRampToValueAtTime(0.16, t0 + 0.003);
      sg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.05);
      snap.connect(sf);
      sf.connect(sg);
      sg.connect(masterGain);
      snap.start(t0);
      snap.stop(t0 + 0.06);

      if (kind === "crackle" || kind === "crossette") {
        for (let i = 0; i < 5; i++) {
          const delay = 0.06 + i * 0.04 + Math.random() * 0.02;
          const pop = ac.createBufferSource();
          pop.buffer = sharedNoise;
          const pf = ac.createBiquadFilter();
          pf.type = "bandpass";
          pf.Q.value = 6;
          pf.frequency.value = between(1800, 4200);
          const pg = ac.createGain();
          pg.gain.setValueAtTime(0.0001, t0 + delay);
          pg.gain.exponentialRampToValueAtTime(0.08, t0 + delay + 0.003);
          pg.gain.exponentialRampToValueAtTime(0.0001, t0 + delay + 0.04);
          pop.connect(pf);
          pf.connect(pg);
          pg.connect(masterGain);
          pop.start(t0 + delay);
          pop.stop(t0 + delay + 0.05);
        }
      }
    }

    /** Sharp go-off boom: CC0 sample preferred, synth fallback. */
    function playExplosionBoom(kind) {
      if (!audioUnlocked || !ensureAudio()) return;
      if (boomBufs.length) {
        const buf = boomBufs[(Math.random() * boomBufs.length) | 0];
        playBuffer(buf, between(0.55, 0.78), between(0.94, 1.06));
        // Tiny synth thump under sample for body
        try {
          const ac = audioCtx;
          const t0 = ac.currentTime;
          const thump = ac.createOscillator();
          const tg = ac.createGain();
          thump.type = "sine";
          thump.frequency.setValueAtTime(between(70, 100), t0);
          thump.frequency.exponentialRampToValueAtTime(36, t0 + 0.22);
          tg.gain.setValueAtTime(0.0001, t0);
          tg.gain.exponentialRampToValueAtTime(0.14, t0 + 0.006);
          tg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.28);
          thump.connect(tg);
          tg.connect(masterGain);
          thump.start(t0);
          thump.stop(t0 + 0.3);
        } catch (_) {}
        return;
      }
      playSynthBoom(kind);
    }

    function resize() {
      W = root.clientWidth || window.innerWidth;
      H = root.clientHeight || window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function loadCakeBundle() {
      if (cakeScriptsInjected) return;
      cakeScriptsInjected = true;
      window.__BIRTHDAY_INTRO_DONE = true;
      for (const src of CAKE_SCRIPTS) {
        const s = document.createElement("script");
        s.type = "module";
        if (src.includes("index-CZPyPNxJ")) s.crossOrigin = "anonymous";
        s.src = src;
        document.body.appendChild(s);
      }
    }

    /** Prep real cake behind the gate early; keep HUD hidden until handoff. */
    function prepCakeEarly() {
      if (cakeScriptsInjected) return;
      document.documentElement.classList.add("intro-cake-warming");
      document.documentElement.classList.remove("intro-cake-ready");
      loadCakeBundle();
      watchCakeReady();
    }

    function watchCakeReady() {
      const start = performance.now();
      const poll = () => {
        if (finished) return;
        const c = document.querySelector("#root canvas");
        if (c && c.width > 8 && c.height > 8) {
          cakeReadyFrames += 1;
          // Require a couple of painted frames so icing/fruit exist under stars.
          if (cakeReadyFrames >= 3) {
            cakeReady = true;
            return;
          }
        }
        if (performance.now() - start > 45000) {
          cakeReady = true; // don't block forever
          return;
        }
        requestAnimationFrame(poll);
      };
      requestAnimationFrame(poll);
    }

    function easeInOut(t) {
      return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    }

    function easeOutCubic(t) {
      return 1 - Math.pow(1 - t, 3);
    }

    function lerp(a, b, t) {
      return a + (b - a) * t;
    }

    function snapshotFromPositions() {
      for (const s of skyStars) {
        s.fromX = s.x;
        s.fromY = s.y;
      }
    }

    /** Stable cake diamond sparkle — exact warm shine, no shake/jitter/twinkle chaos. */
    function makeCakeStyleStar(x, y) {
      const roll = Math.random();
      // Match v3 cake palette mix: primary / secondary / accent / ice
      let hue = 42;
      let brightness = 74;
      if (roll < 0.48) {
        hue = between(40, 46);
        brightness = between(70, 78);
      } else if (roll < 0.68) {
        hue = between(36, 44);
        brightness = between(66, 74);
      } else if (roll < 0.82) {
        hue = between(42, 50);
        brightness = between(78, 86);
      } else {
        hue = between(44, 52);
        brightness = between(72, 80);
      }
      // Dimmer fraction like cake selective-dim (same style, quieter)
      const dim = Math.random() < 0.28 ? 0.42 : 1;
      return {
        x,
        y,
        fromX: x,
        fromY: y,
        tx: x,
        ty: y,
        gx: x,
        gy: y,
        cx: x,
        cy: y,
        hue,
        brightness: brightness * dim,
        size: between(1.35, 2.35),
        flare: between(1.6, 3.2), // static diamond cross length
        alpha: between(0.78, 0.98) * (0.55 + 0.45 * dim),
        rot: between(-0.2, 0.2), // fixed — never animated
        branchAng: 0,
        radius0: 0,
        tornado: 1,
        spinPhase: Math.random() * Math.PI * 2,
        spins: 2.4,
        cakeDepth: 0,
        colorT: Math.random(), // 0 core gold → 1 rim blue for nebula
      };
    }

    function pinSkyStar(src, force) {
      if (skyStars.length >= MAX_SKY) return false;
      if (!force && Math.random() > 0.4) return false;
      const s = makeCakeStyleStar(src.x, src.y);
      if (src.lineWidth) s.size = Math.max(1.2, Math.min(2.6, src.lineWidth * 1.05));
      s.alpha = Math.max(0.7, Math.min(1, src.alpha || 0.92));
      skyStars.push(s);
      return true;
    }

    function harvestSkyFromField(forceMore) {
      const keep = [];
      for (const p of particles) {
        if (p.alpha > 0.1 && pinSkyStar(p, forceMore || Math.random() < 0.6)) {
          /* harvested */
        } else if (p.alpha > 0.03) {
          keep.push(p);
        }
      }
      particles = keep;
      const keepSparks = [];
      for (const s of sparks) {
        if (s.alpha > 0.12 && pinSkyStar(s, forceMore || Math.random() < 0.45)) {
          /* harvested */
        } else if (s.alpha > 0.03) {
          keepSparks.push(s);
        }
      }
      sparks = keepSparks;
      if (forceMore) {
        const want = Math.min(MAX_SKY, W < 720 ? 420 : 640);
        // Cap how many we invent in one call to avoid a one-frame hitch after fireworks.
        let budget = 180;
        while (skyStars.length < want && budget-- > 0) {
          skyStars.push(makeCakeStyleStar(between(0, W), between(0, H)));
        }
      }
    }

    /** Sample glyph pixels so stars can write a line of text. */
    function sampleTextPoints(text, scale) {
      const base = Math.min(W, H);
      const fontPx = Math.round(base * 0.042 * (scale || 1));
      const pad = Math.ceil(fontPx * 0.35);
      // Keep glyph bitmap modest — full-bleed 2k getImageData was freezing the tab.
      glyphCanvas.width = Math.max(64, Math.min(1100, Math.floor(W * 0.88)));
      glyphCanvas.height = Math.max(48, Math.floor(fontPx * 2.2));
      glyphCtx.clearRect(0, 0, glyphCanvas.width, glyphCanvas.height);
      glyphCtx.fillStyle = "#fff";
      glyphCtx.strokeStyle = "#fff";
      glyphCtx.textAlign = "center";
      glyphCtx.textBaseline = "middle";
      glyphCtx.font = `italic 500 ${fontPx}px "Playfair Display","Noto Serif SC",serif`;
      let fs = fontPx;
      while (fs > 12 && glyphCtx.measureText(text).width > glyphCanvas.width - pad * 2) {
        fs -= 1;
        glyphCtx.font = `italic 500 ${fs}px "Playfair Display","Noto Serif SC",serif`;
      }
      glyphCtx.lineWidth = Math.max(1.8, fs * 0.055);
      glyphCtx.lineJoin = "round";
      glyphCtx.strokeText(text, glyphCanvas.width / 2, glyphCanvas.height / 2);
      glyphCtx.fillText(text, glyphCanvas.width / 2, glyphCanvas.height / 2);
      const { data, width, height } = glyphCtx.getImageData(0, 0, glyphCanvas.width, glyphCanvas.height);
      const hits = [];
      const step = Math.max(3, Math.round(fs / 12));
      for (let y = 0; y < height; y += step) {
        for (let x = 0; x < width; x += step) {
          if (data[(y * width + x) * 4 + 3] > 160) hits.push({ x, y });
        }
      }
      for (let i = hits.length - 1; i > 0; i--) {
        const j = (Math.random() * (i + 1)) | 0;
        const tmp = hits[i];
        hits[i] = hits[j];
        hits[j] = tmp;
      }
      const ox = (W - glyphCanvas.width) / 2;
      const oy = H * 0.42 - glyphCanvas.height / 2;
      const pts = [];
      const n = skyStars.length;
      if (!hits.length) {
        for (let i = 0; i < n; i++) pts.push({ x: W * 0.5, y: H * 0.42 });
        return pts;
      }
      for (let i = 0; i < n; i++) {
        const h = hits[i % hits.length];
        pts.push({
          x: ox + h.x + between(-0.35, 0.35),
          y: oy + h.y + between(-0.35, 0.35),
        });
      }
      return pts;
    }

    function assignWordTargets(lineSpec) {
      snapshotFromPositions();
      const pts = sampleTextPoints(lineSpec.text, lineSpec.scale);
      // Index-order assign (O(n)) — avoid per-line O(n log n) sort hitch on weak devices.
      for (let i = 0; i < skyStars.length; i++) {
        const s = skyStars[i];
        const p = pts[i % pts.length];
        s.tx = p.x;
        s.ty = p.y;
        s.alpha = Math.min(1, Math.max(0.8, s.alpha));
      }
    }

    /**
     * formwork-nebula spiral (MIT: shellcat-com/formwork-nebula):
     * BRANCHES=4, SPIN=0.9, RND=0.42, POW=2.6, radius^1.4, core→rim #ffd9a0→#5a6cff
     */
    function assignNebulaTargets() {
      snapshotFromPositions();
      // Exact formwork-nebula constants (shellcat-com/formwork-nebula, MIT)
      const BRANCHES = 4;
      const SPIN = 1.05; // slightly tighter coils so arms read in 2D
      const RND = 0.28; // less scatter than stock 0.42 → clearer arm ridges
      const POW = 2.6;
      const R = Math.min(W, H) * 0.5;
      const cx = W * 0.5;
      const cy = H * 0.48;
      // Mostly face-on so the 4 spiral arms stay readable in 2D
      const tilt = 0.82;
      for (let i = 0; i < skyStars.length; i++) {
        const s = skyStars[i];
        const radius = Math.pow(Math.random(), 1.4) * R;
        const branch = ((i % BRANCHES) / BRANCHES) * Math.PI * 2;
        const spin = radius * SPIN;
        const rx = Math.pow(Math.random(), POW) * (Math.random() < 0.5 ? 1 : -1) * RND * radius;
        const ry = Math.pow(Math.random(), POW) * (Math.random() < 0.5 ? 1 : -1) * RND * radius * 0.35;
        const rz = Math.pow(Math.random(), POW) * (Math.random() < 0.5 ? 1 : -1) * RND * radius;
        const ang0 = branch + spin;
        s.branchAng = ang0;
        s.radius0 = radius;
        s.rx = rx;
        s.ry = ry;
        s.rz = rz;
        s.tornado = 1;
        s.colorT = radius / R;
        s.gx = cx + Math.cos(ang0) * radius + rx;
        s.gy = cy + (Math.sin(ang0) * radius + rz) * tilt + ry * 10;
        s.tx = s.gx;
        s.ty = s.gy;
        // Core #ffd9a0 → rim #5a6cff
        s.hue = lerp(38, 232, s.colorT);
        s.brightness = lerp(74, 66, s.colorT);
      }
    }

    /**
     * Project a world point with the v3 cake camera (pos/fov/target) into CSS pixels.
     * Adapts to desktop + phone via current W/H aspect.
     */
    function projectCakeCam(wx, wy, wz) {
      const eye = CAKE_CAM;
      let fx = eye.tx - eye.x;
      let fy = eye.ty - eye.y;
      let fz = eye.tz - eye.z;
      const fl = Math.hypot(fx, fy, fz) || 1;
      fx /= fl;
      fy /= fl;
      fz /= fl;
      // right = forward × worldUp
      let rx = fy * 0 - fz * 1;
      let ry = fz * 0 - fx * 0;
      let rz = fx * 1 - fy * 0;
      const rl = Math.hypot(rx, ry, rz) || 1;
      rx /= rl;
      ry /= rl;
      rz /= rl;
      // up = right × forward
      const ux = ry * fz - rz * fy;
      const uy = rz * fx - rx * fz;
      const uz = rx * fy - ry * fx;

      const dx = wx - eye.x;
      const dy = wy - eye.y;
      const dz = wz - eye.z;
      const depth = dx * fx + dy * fy + dz * fz;
      if (depth <= 0.05) {
        return { x: W * 0.5, y: H * 0.7, depth };
      }
      const vx = dx * rx + dy * ry + dz * rz;
      const vy = dx * ux + dy * uy + dz * uz;
      const aspect = Math.max(0.5, W / Math.max(1, H));
      const f = 1 / Math.tan(((eye.fov * Math.PI) / 180) / 2);
      const ndcX = ((vx / depth) * f) / aspect;
      const ndcY = (vy / depth) * f;
      return {
        x: (ndcX * 0.5 + 0.5) * W,
        y: (-ndcY * 0.5 + 0.5) * H,
        depth,
      };
    }

    const CAKE_BANDS = [
      { t0: 0.0, t1: 0.28, r: 1.05 }, // bottom tier
      { t0: 0.28, t1: 0.52, r: 0.82 },
      { t0: 0.52, t1: 0.74, r: 0.62 },
      { t0: 0.74, t1: 0.88, r: 0.32 },
      { t0: 0.88, t1: 1.0, r: 0.17 }, // top sparkler
    ];

    /** Sample one on-screen cake particle using v3 la/pp + group Y rot + real camera. */
    function sampleCakePointForTier(tierIdx) {
      const band = CAKE_BANDS[Math.max(0, Math.min(CAKE_BANDS.length - 1, tierIdx | 0))];
      const t = lerp(band.t0, band.t1, Math.random());
      const F = t * CAKE_LA - CAKE_LA / 2;
      const shell = Math.random() < 0.8;
      const X = CAKE_PP * band.r * (shell ? 0.9 + 0.1 * Math.random() : Math.sqrt(Math.random()) * 0.75);
      const te = Math.random() * Math.PI * 2;
      const lx = Math.cos(te) * X;
      const ly = F;
      const lz = Math.sin(te) * X;
      // Cake group rotation [0, -PI/4, 0]
      const cy = Math.cos(CAKE_GROUP_Y);
      const sy = Math.sin(CAKE_GROUP_Y);
      const wx = lx * cy - lz * sy;
      const wy = ly;
      const wz = lx * sy + lz * cy;
      const p = projectCakeCam(wx, wy, wz);
      return { cx: p.x, cy: p.y, depth: p.depth, tier: tierIdx };
    }

    function assignCakeTargets() {
      snapshotFromPositions();
      // Outer galaxy stars (large radius0) → bottom tier first; inner → upper tiers.
      const order = skyStars
        .map((s, i) => ({ s, i, r: s.radius0 || 0 }))
        .sort((a, b) => b.r - a.r);
      const n = order.length || 1;
      for (let k = 0; k < order.length; k++) {
        const s = order[k].s;
        const tierIdx = Math.min(CAKE_BANDS.length - 1, Math.floor((k / n) * CAKE_BANDS.length));
        const p = sampleCakePointForTier(tierIdx);
        s.cx = p.cx;
        s.cy = p.cy;
        s.tx = p.cx;
        s.ty = p.cy;
        s.cakeDepth = p.depth;
        s.tierIdx = tierIdx;
        s.spins = between(1.6, 3.2);
        s.spinPhase = Math.random() * Math.PI * 2;
        s.gx = s.x;
        s.gy = s.y;
        s.baseSize = s.size || 1.6;
        // Bottom tier settles first; a few keep moving until the end.
        s.settleDelay = tierIdx * 0.13 + Math.random() * 0.06;
        if (Math.random() < 0.09) s.settleDelay = 0.62 + Math.random() * 0.32;
        const roll = Math.random();
        if (roll < 0.5) {
          s.hue = between(40, 46);
          s.brightness = between(70, 78);
        } else if (roll < 0.75) {
          s.hue = between(36, 44);
          s.brightness = between(66, 74);
        } else {
          s.hue = between(42, 50);
          s.brightness = between(76, 84);
        }
        if (Math.random() < 0.28) s.brightness *= 0.42;
      }
    }

    function updateLerpMorph(u) {
      const e = easeInOut(Math.min(1, u));
      for (const s of skyStars) {
        s.x = lerp(s.fromX, s.tx, e);
        s.y = lerp(s.fromY, s.ty, e);
        s.alpha = Math.min(1, 0.78 + e * 0.2);
      }
    }

    function updateNebula(u) {
      const e = easeInOut(Math.min(1, u));
      const cx = W * 0.5;
      const cy = H * 0.48;
      const tilt = 0.82;
      const spinExtra = e * 4.2;
      for (const s of skyStars) {
        const ang = s.branchAng + spinExtra;
        const r = s.radius0;
        const x3 = Math.cos(ang) * r + (s.rx || 0);
        const z3 = Math.sin(ang) * r + (s.rz || 0);
        const y3 = s.ry || 0;
        const tx = cx + x3;
        const ty = cy + z3 * tilt + y3 * 10;
        s.x = lerp(s.fromX, tx, e);
        s.y = lerp(s.fromY, ty, e);
        s.gx = tx;
        s.gy = ty;
        s.alpha = Math.min(1, 0.75 + e * 0.22);
      }
    }

    /**
     * Continuous galaxy→cake: keep turning, curl arms inward, then settle
     * bottom-tier-first onto real on-screen cake seats. Never freezes if cake is slow.
     */
    function updateSpiral(elapsed) {
      const cx = W * 0.5;
      const cy = H * 0.48;
      const tilt = 0.82;
      const spin = elapsed * 0.00055;
      const curl = easeInOut(Math.min(1, elapsed / SPIRAL_CURL_MS));
      const settleU = Math.max(0, (elapsed - SETTLE_DELAY_MS) / SETTLE_MS);
      let settled = 0;

      for (const s of skyStars) {
        const ang = (s.branchAng || 0) + spin * (0.85 + (s.tornado || 1) * 0.25);
        const r = (s.radius0 || 40) * (1 - curl * 0.62);
        const gx = cx + Math.cos(ang) * r + (s.rx || 0) * (1 - curl * 0.5);
        const gy = cy + (Math.sin(ang) * r + (s.rz || 0)) * tilt + (s.ry || 0) * 8;

        const delay = s.settleDelay != null ? s.settleDelay : 0;
        const local = Math.max(0, Math.min(1, (settleU - delay) / Math.max(0.2, 1 - delay * 0.55)));
        const se = easeInOut(local);

        const orbit = Math.hypot(gx - s.cx, gy - s.cy) * (1 - se) * 0.9;
        const sang = (s.spinPhase || 0) + se * Math.PI * 2 * (s.spins || 2.2);
        const sx = s.cx + Math.cos(sang) * orbit * 0.45;
        const sy = s.cy + Math.sin(sang) * orbit * 0.22;
        const tx = lerp(sx, s.cx, se);
        const ty = lerp(sy, s.cy, se);

        // Continuous path: galaxy seat → spiraling approach → cake seat (no jump).
        s.x = lerp(gx, tx, se);
        s.y = lerp(gy, ty, se);
        s.gx = gx;
        s.gy = gy;

        const base = s.baseSize || s.size || 1.6;
        s.size = lerp(base, base * 0.55, se);
        // Fade settled stars so real icing/fruit shows through underneath.
        s.alpha = lerp(0.92, 0.02, se * se);
        if (se > 0.92) settled += 1;
      }

      // Punch through the dark veil as stars settle (cake is already painting behind).
      const reveal = Math.min(1, settleU * 1.05);
      veilAlpha = lerp(1, 0.08, easeInOut(reveal));
      if (reveal > 0.12) root.style.background = "transparent";

      const allSettled = settled >= skyStars.length * 0.9;
      // Success path: cake has a full frame AND stars mostly home.
      // If cake is slow, keep the galaxy gently turning (curl capped) until ready.
      if (cakeReady && (allSettled || settleU >= 1.05)) {
        finishHandoff();
      } else if (settleU >= 1.35 && cakeReady) {
        finishHandoff();
      }
    }

    /**
     * Cake diamond sparkle shine: diamond body + static cross flare + bright core.
     * No position shake, no blink strobe, no rotating twinkle chaos.
     */
    function drawSparklePoint(s) {
      const a = s.alpha != null ? s.alpha : 0.9;
      const size = s.size || 1.6;
      const bright = s.brightness != null ? s.brightness : 74;
      const hue = s.hue != null ? s.hue : 42;
      const x = s.x;
      const y = s.y;

      // Soft warm bloom (stable — no blink)
      ctx.beginPath();
      ctx.arc(x, y, size * 0.95, 0, Math.PI * 2);
      ctx.fillStyle = `hsla(${hue},90%,${Math.min(bright + 4, 82)}%,${a * 0.18})`;
      ctx.fill();

      // Diamond facet — cake gold, not white wash
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(s.rot || 0);
      drawDiamond(0, 0, size);
      ctx.fillStyle = `hsla(${hue},100%,${bright}%,${a})`;
      ctx.fill();
      ctx.restore();

      // Specular cross flare (cake diamond glitter family) — fixed length, no flicker
      const fl = size * (s.flare || 2.2);
      ctx.strokeStyle = `hsla(${hue},85%,${Math.min(bright + 12, 88)}%,${a * 0.5})`;
      ctx.lineWidth = Math.max(0.55, size * 0.16);
      ctx.beginPath();
      ctx.moveTo(x - fl, y);
      ctx.lineTo(x + fl, y);
      ctx.moveTo(x, y - fl * 0.8);
      ctx.lineTo(x, y + fl * 0.8);
      ctx.stroke();

      // Warm core (keep gold — avoid icy white)
      ctx.beginPath();
      ctx.arc(x, y, size * 0.22, 0, Math.PI * 2);
      ctx.fillStyle = `hsla(${hue},55%,90%,${a * 0.7})`;
      ctx.fill();
    }

    function revealControls() {
      document.documentElement.classList.remove("intro-cake-warming");
      document.documentElement.classList.add("intro-cake-ready");
      // Soft-fade island accents / HUD after class flip
      window.setTimeout(() => {
        document.querySelectorAll(".island-accent").forEach((el) => {
          el.style.transition = "opacity 1.15s ease";
          el.style.opacity = "";
          el.style.visibility = "";
        });
      }, 40);
    }

    /** Final gate teardown after cake has painted and stars settled (or skip/watchdog). */
    function finishHandoff() {
      if (finished) return;
      finished = true;
      phase = "leaving";
      alive = false;
      if (raf) cancelAnimationFrame(raf);
      if (handoffWatch) {
        window.clearTimeout(handoffWatch);
        handoffWatch = 0;
      }
      root.style.pointerEvents = "none";
      root.style.background = "transparent";
      try {
        root.style.cursor = "default";
      } catch (_) {}
      // Ensure cake is loading even on skip/watchdog paths.
      prepCakeEarly();

      const t0 = performance.now();
      const fadeOut = (now) => {
        const u = Math.min(1, (now - t0) / 950);
        veilAlpha = Math.max(0, (1 - u) * 0.12);
        for (const s of skyStars) s.alpha = Math.max(0, (s.alpha || 0) * (1 - u));
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, W, H);
        if (veilAlpha > 0.01) {
          ctx.fillStyle = `rgba(7,11,24,${veilAlpha})`;
          ctx.fillRect(0, 0, W, H);
        }
        ctx.globalCompositeOperation = "lighter";
        for (const s of skyStars) if ((s.alpha || 0) > 0.01) drawSparklePoint(s);
        ctx.globalCompositeOperation = "source-over";
        if (u < 1) {
          raf = requestAnimationFrame(fadeOut);
          return;
        }
        root.style.opacity = "0";
        root.setAttribute("aria-hidden", "true");
        revealControls();
        try {
          if (masterGain && audioCtx) {
            const t = audioCtx.currentTime;
            masterGain.gain.cancelScheduledValues(t);
            masterGain.gain.setValueAtTime(Math.max(masterGain.gain.value, 0.0001), t);
            masterGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
          }
        } catch (_) {}
        window.setTimeout(() => {
          try {
            root.remove();
          } catch (_) {}
          try {
            handoffStyle.remove();
          } catch (_) {}
          try {
            if (audioCtx) audioCtx.close();
          } catch (_) {}
        }, 400);
      };
      raf = requestAnimationFrame(fadeOut);
    }

    /** Skip / reduced-motion / watchdog entry — still never hard-cut if cake is mid-load. */
    function leaveToCake() {
      prepCakeEarly();
      if (cakeReady || reduce) {
        finishHandoff();
        return;
      }
      // Wait briefly for first cake frame while spiral could still be mid-flight.
      const start = performance.now();
      const wait = () => {
        if (finished) return;
        if (cakeReady || performance.now() - start > 8000) {
          finishHandoff();
          return;
        }
        requestAnimationFrame(wait);
      };
      requestAnimationFrame(wait);
    }

    function setPhase(next) {
      phase = next;
      phaseStart = performance.now();
    }

    /** Fireworks done → linger → star-written lines → formwork nebula → cake silhouette. */
    function beginExit() {
      if (finished || phase !== "show") return;
      for (const r of rockets) {
        if (r.voice && r.voice.stop) r.voice.stop();
        r.alive = false;
      }
      rockets = [];
      skip.style.transition = "opacity 0.55s ease";
      skip.style.opacity = "0";
      skip.style.pointerEvents = "none";

      if (reduce) {
        leaveToCake();
        return;
      }

      // Never leave #intro-gate covering the cake if the star story stalls.
      if (handoffWatch) window.clearTimeout(handoffWatch);
      handoffWatch = window.setTimeout(() => {
        if (!finished) leaveToCake();
      }, HANDOFF_WATCHDOG_MS);

      harvestSkyFromField(true);
      midHarvestDone = false;
      wordsStarted = false;
      setPhase("linger");
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(loop);
    }

    function startWords() {
      // CRITICAL: must be once — previously called every RAF while fonts.load pending,
      // stacking getImageData work and freezing the tab (and trapping gestures under the gate).
      if (wordsStarted || finished) return;
      wordsStarted = true;
      wordIndex = 0;
      wordSub = "morph";
      // Warm the real cake under the gate during the pact lines (empty-cache friendly).
      prepCakeEarly();
      try {
        assignWordTargets(LINES[0]);
      } catch (_) {
        // If glyph sampling fails, still advance so we never freeze on linger.
      }
      setPhase("words");
    }

    function advanceSequence(now) {
      const elapsed = now - phaseStart;
      if (phase === "linger") {
        // One mid-linger harvest only (not every frame).
        if (!midHarvestDone && elapsed > LINGER_MS * 0.2) {
          midHarvestDone = true;
          harvestSkyFromField(false);
        }
        // Top up sky stars across a few frames instead of one hitchy burst.
        if (skyStars.length < Math.min(MAX_SKY, W < 720 ? 420 : 640)) {
          let budget = 60;
          while (skyStars.length < Math.min(MAX_SKY, W < 720 ? 420 : 640) && budget-- > 0) {
            skyStars.push(makeCakeStyleStar(between(0, W), between(0, H)));
          }
        }
        for (const p of particles) p.alpha -= 0.01;
        particles = particles.filter((p) => p.alpha > 0.03);
        for (const s of sparks) s.alpha -= 0.018;
        sparks = sparks.filter((s) => s.alpha > 0.03);
        if (elapsed >= LINGER_MS) startWords();
        return;
      }
      if (phase === "words") {
        if (wordSub === "morph") {
          const u = Math.min(1, elapsed / WORD_MORPH_MS);
          updateLerpMorph(u);
          if (u >= 1) {
            wordSub = "hold";
            phaseStart = now;
          }
        } else {
          // Hold formed line
          if (elapsed >= WORD_HOLD_MS) {
            wordIndex += 1;
            if (wordIndex < LINES.length) {
              wordSub = "morph";
              try {
                assignWordTargets(LINES[wordIndex]);
              } catch (_) {}
              phaseStart = now;
            } else {
              try {
                assignNebulaTargets();
              } catch (_) {}
              setPhase("nebula");
            }
          }
        }
        return;
      }
      if (phase === "nebula") {
        const u = Math.min(1, elapsed / NEBULA_MS);
        updateNebula(u);
        if (u >= 1) {
          try {
            assignCakeTargets();
          } catch (_) {}
          // Continuous spiral: keep turning → curl inward → settle (no hold freeze).
          setPhase("spiral");
        }
        return;
      }
      if (phase === "spiral") {
        updateSpiral(elapsed);
        return;
      }
    }

    function drawSequence() {
      ctx.globalCompositeOperation = "source-over";
      // Clear fully so the warming cake can show through once veilAlpha drops.
      ctx.clearRect(0, 0, W, H);
      const bgA = phase === "spiral" ? veilAlpha : 1;
      if (bgA > 0.001) {
        ctx.fillStyle = `rgba(7,11,24,${bgA})`;
        ctx.fillRect(0, 0, W, H);
      }

      if (phase === "nebula" || (phase === "spiral" && veilAlpha > 0.2)) {
        const g = ctx.createRadialGradient(W * 0.5, H * 0.46, 4, W * 0.5, H * 0.46, Math.min(W, H) * 0.52);
        g.addColorStop(0, `rgba(255, 217, 160,${0.09 * Math.min(1, bgA)})`);
        g.addColorStop(0.55, `rgba(90, 108, 255,${0.05 * Math.min(1, bgA)})`);
        g.addColorStop(1, "rgba(7, 11, 24, 0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      }

      ctx.globalCompositeOperation = "lighter";
      if (phase === "linger") {
        for (const p of particles) drawParticle(p);
        for (const s of sparks) {
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
          ctx.fillStyle = `hsla(${s.hue},100%,78%,${s.alpha})`;
          ctx.fill();
        }
      }
      for (const s of skyStars) {
        if ((s.alpha || 0) > 0.015) drawSparklePoint(s);
      }
      ctx.globalCompositeOperation = "source-over";
    }

    function onActivate() {
      // Clicks only unlock audio — never skip the star-word / nebula story.
      // Use Skip › to jump ahead. Auto beginExit runs after the short fireworks.
      unlockAudio();
      enterArmed = true;
    }

    function makeParticle(position, hue, type, angle, speed, vz) {
      const config = EXPLOSION_CONFIGS[type] || EXPLOSION_CONFIGS.peony;
      const spd = (speed != null ? speed : between(config.speed[0], config.speed[1])) * SCALE;
      const ang = angle != null ? angle : between(0, Math.PI * 2);
      let vz0;
      if (vz !== undefined) vz0 = vz * SCALE;
      else if (config.spread3d) vz0 = between(-spd * 0.5, spd * 0.5);
      else vz0 = 0;
      const trail = [];
      for (let i = 0; i < config.trailMemory; i++) trail.push({ x: position.x, y: position.y });
      return {
        x: position.x,
        y: position.y,
        z: 0,
        angle: ang,
        speed: spd,
        vz: vz0,
        hue: hue + between(-config.hueVariation, config.hueVariation),
        brightness: between(config.brightness[0], config.brightness[1]),
        decay: between(config.decay[0], config.decay[1]),
        alpha: 1,
        lineWidth: BASE_SIZE * config.lineWidthScale,
        shape: config.shape,
        sparkle: config.sparkle,
        strobe: config.strobe,
        gravity: config.gravity,
        friction: config.friction,
        type,
        trail,
        trailHead: 0,
        sparkleTimer: 0,
        depthScale: 1,
        hasCrackled: false,
        hasSplit: false,
      };
    }

    function pushSpark(position, hue) {
      const ang = Math.random() * Math.PI * 2;
      const spd = between(3, 8);
      sparks.push({
        x: position.x,
        y: position.y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        hue: hue + between(-20, 20),
        size: between(0.5, 1.5),
        decay: between(0.02, 0.04),
        alpha: 1,
      });
    }

    function createBurst(variant, position, hue) {
      const out = [];
      const lineWidth = BASE_SIZE;

      switch (variant) {
        case "saturn": {
          const velocity = between(4, 6);
          const shellCount = (between(25, 35)) | 0;
          for (let i = 0; i < shellCount; i++) {
            const rad = (i / shellCount) * Math.PI * 2;
            out.push(
              makeParticle(position, hue, "peony", rad + between(-0.05, 0.05), velocity + between(-0.25, 0.25))
            );
          }
          const fillCount = (between(40, 60)) | 0;
          for (let i = 0; i < fillCount; i++) {
            out.push(makeParticle(position, hue, "peony", between(0, Math.PI * 2), velocity * Math.random()));
          }
          const ringRotation = between(0, Math.PI * 2);
          const ringCount = (between(40, 55)) | 0;
          const ringVx = velocity * between(2, 3);
          const ringVy = velocity * 0.6;
          const cosR = Math.cos(ringRotation);
          const sinR = Math.sin(ringRotation);
          for (let i = 0; i < ringCount; i++) {
            const rad = (i / ringCount) * Math.PI * 2;
            const cx = Math.cos(rad) * ringVx + between(-0.25, 0.25);
            const cy = Math.sin(rad) * ringVy + between(-0.25, 0.25);
            const vx = cx * cosR - cy * sinR;
            const vy = cx * sinR + cy * cosR;
            const vz = Math.sin(rad) * velocity * 0.8;
            out.push(makeParticle(position, hue + 60, "ring", Math.atan2(vy, vx), Math.hypot(vx, vy), vz));
          }
          break;
        }
        case "dahlia": {
          const petalCount = (between(6, 9)) | 0;
          const particlesPerPetal = (between(8, 12)) | 0;
          for (let petal = 0; petal < petalCount; petal++) {
            const baseAngle = (petal / petalCount) * Math.PI * 2;
            const petalHue = hue + (petal % 2 === 0 ? 25 : -25);
            for (let i = 0; i < particlesPerPetal; i++) {
              out.push(makeParticle(position, petalHue, "dahlia", baseAngle + between(-0.3, 0.3)));
            }
          }
          break;
        }
        case "heart": {
          const velocity = between(3, 5);
          const count = (between(60, 80)) | 0;
          const rotation = between(-0.3, 0.3);
          const cosR = Math.cos(rotation);
          const sinR = Math.sin(rotation);
          for (let i = 0; i < count; i++) {
            const t = (i / count) * Math.PI * 2;
            const hx = 16 * Math.pow(Math.sin(t), 3);
            const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
            const s = velocity / 16;
            const vx = hx * s;
            const vy = hy * s;
            const rvx = vx * cosR - vy * sinR;
            const rvy = vx * sinR + vy * cosR;
            out.push(
              makeParticle(
                position,
                hue,
                "heart",
                Math.atan2(rvy, rvx),
                Math.max(0.1, Math.hypot(rvx, rvy) + between(-0.15, 0.15))
              )
            );
          }
          break;
        }
        case "spiral": {
          const arms = (between(3, 5)) | 0;
          const particlesPerArm = (between(15, 20)) | 0;
          const twist = between(2, 3.5);
          const baseRotation = between(0, Math.PI * 2);
          for (let arm = 0; arm < arms; arm++) {
            const baseAngle = baseRotation + (arm / arms) * Math.PI * 2;
            const armHue = hue + arm * (360 / arms / 3);
            for (let i = 0; i < particlesPerArm; i++) {
              const progress = i / particlesPerArm;
              out.push(
                makeParticle(position, armHue, "spiral", baseAngle + progress * twist, 2 + progress * 8 + between(-0.3, 0.3))
              );
            }
          }
          break;
        }
        case "flower": {
          const velocity = between(4, 7);
          const count = (between(70, 90)) | 0;
          const petals = (between(2, 4)) | 0;
          const rotation = between(0, Math.PI * 2);
          for (let i = 0; i < count; i++) {
            const t = (i / count) * Math.PI * 2;
            const speed = velocity * Math.abs(Math.cos(petals * t));
            if (speed < 0.3) continue;
            out.push(
              makeParticle(position, hue + between(-15, 15), "flower", t + rotation, speed + between(-0.2, 0.2))
            );
          }
          break;
        }
        case "concentric": {
          const outerCount = (between(35, 50)) | 0;
          const outerSpeed = between(7, 10);
          for (let i = 0; i < outerCount; i++) {
            const angle = (i / outerCount) * Math.PI * 2;
            out.push(
              makeParticle(position, hue, "ring", angle + between(-0.05, 0.05), outerSpeed + between(-0.25, 0.25))
            );
          }
          const innerCount = (between(25, 35)) | 0;
          const innerSpeed = between(3, 5);
          for (let i = 0; i < innerCount; i++) {
            const angle = (i / innerCount) * Math.PI * 2;
            out.push(
              makeParticle(
                position,
                hue + 120,
                "ring",
                angle + between(-0.05, 0.05),
                innerSpeed + between(-0.25, 0.25)
              )
            );
          }
          break;
        }
        default: {
          const type = EXPLOSION_CONFIGS[variant] ? variant : "chrysanthemum";
          const config = EXPLOSION_CONFIGS[type];
          const count = (between(config.particleCount[0], config.particleCount[1])) | 0;
          const effectiveHue = type === "brocade" ? between(35, 50) : hue;
          for (let i = 0; i < count; i++) {
            let angle;
            let speed;
            if (type === "ring") {
              angle = (i / count) * Math.PI * 2;
              speed = between(config.speed[0], config.speed[1]) * 0.5 + config.speed[0] * 0.5;
            }
            out.push(makeParticle(position, effectiveHue, type, angle, speed));
          }
        }
      }
      void lineWidth;
      return out;
    }

    function explode(x, y, hue, variant, voice) {
      const kind = variant || nextVariant();
      if (voice && voice.stop) voice.stop();
      particles.push(...createBurst(kind, { x, y }, hue));
      // Whistle cut → boom go-off (launch then explode)
      playExplosionBoom(kind);
    }

    function launchRocket(forcedVariant) {
      const x = W * (0.08 + Math.random() * 0.84);
      const targetY = H * (0.08 + Math.random() * 0.48);
      const hue = Math.random() * 360;
      const variant = forcedVariant || nextVariant();
      const voice = startLaunchWhistle();
      rockets.push({
        x,
        y: H + 12,
        tx: x + (Math.random() - 0.5) * W * 0.22,
        ty: targetY,
        speed: 3.6 + Math.random() * 2.4,
        hue,
        variant,
        voice,
        trail: [],
        alive: true,
      });
    }

    function drawStar(cx, cy, size, points, rot) {
      ctx.beginPath();
      for (let i = 0; i < points * 2; i++) {
        const r = i % 2 === 0 ? size : size * 0.4;
        const a = rot + (i * Math.PI) / points;
        const px = cx + Math.cos(a) * r;
        const py = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    }

    function drawDiamond(cx, cy, size) {
      ctx.beginPath();
      ctx.moveTo(cx, cy - size);
      ctx.lineTo(cx + size * 0.65, cy);
      ctx.lineTo(cx, cy + size);
      ctx.lineTo(cx - size * 0.65, cy);
      ctx.closePath();
    }

    function tick(dt) {
      if (phase !== "show") return;
      // Shorter, lighter show — still multi-variant, not endless
      spawnAcc += dt;
      const spawnEvery = 16;
      const maxRockets = 7;
      if (spawnAcc > spawnEvery && rockets.length < maxRockets) {
        spawnAcc = 0;
        const volley = Math.random() < 0.45 ? 2 : 1;
        for (let i = 0; i < volley; i++) launchRocket();
      }

      for (const r of rockets) {
        if (!r.alive) continue;
        const dx = r.tx - r.x;
        const dy = r.ty - r.y;
        const dist = Math.hypot(dx, dy) || 1;
        r.speed *= Math.pow(1.038, dt);
        r.x += (dx / dist) * r.speed * dt;
        r.y += (dy / dist) * r.speed * dt;
        r.trail.unshift({ x: r.x, y: r.y });
        if (r.trail.length > 12) r.trail.pop();
        if (dist < 8 || r.y <= r.ty) {
          r.alive = false;
          explode(r.x, r.y, r.hue, r.variant, r.voice);
        }
      }
      rockets = rockets.filter((r) => r.alive);

      const newParticles = [];
      for (const p of particles) {
        const len = p.trail.length;
        p.trailHead = (p.trailHead - 1 + len) % len;
        p.trail[p.trailHead].x = p.x;
        p.trail[p.trailHead].y = p.y;

        p.speed *= Math.pow(p.friction, dt);
        p.vz *= Math.pow(p.friction, dt);
        p.x += Math.cos(p.angle) * p.speed * dt;
        p.y += (Math.sin(p.angle) * p.speed + p.gravity) * dt;
        p.z += p.vz * dt;
        p.depthScale = PERSPECTIVE / (PERSPECTIVE + p.z);
        p.alpha -= p.decay * dt;
        p.sparkleTimer += dt;

        if (p.type === "crackle" && !p.hasCrackled && p.alpha <= 0.4) {
          p.hasCrackled = true;
          for (let j = 0; j < 14; j++) pushSpark({ x: p.x, y: p.y }, p.hue);
        }
        if (p.type === "crossette" && !p.hasSplit && p.alpha < 0.5) {
          p.hasSplit = true;
          for (let i = 0; i < 4; i++) {
            const angle = p.angle + (Math.PI / 2) * i + Math.PI / 4;
            newParticles.push(makeParticle({ x: p.x, y: p.y }, p.hue, "peony", angle, between(3, 6)));
          }
        }
      }
      particles.push(...newParticles);
      const still = [];
      for (const p of particles) {
        if (p.alpha > 0) still.push(p);
        else if (p.y < H * 0.72 && (p.sparkle || p.shape === "star" || p.shape === "diamond")) {
          pinSkyStar(p, false);
        }
      }
      particles = still;

      for (const s of sparks) {
        s.vx *= Math.pow(0.94, dt);
        s.vy *= Math.pow(0.94, dt);
        s.vy += 0.3 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.alpha -= s.decay * dt;
      }
      const liveSparks = [];
      for (const s of sparks) {
        if (s.alpha > 0) liveSparks.push(s);
        else if (s.y < H * 0.75) pinSkyStar(s, false);
      }
      sparks = liveSparks;
      // Sky leftovers stay still — no drift/shake while fireworks finish.
    }

    function drawParticle(p) {
      if (p.strobe && p.sparkleTimer % 6 < 3) return;
      const ds = p.depthScale;
      const len = p.trail.length;
      const trailEnd = p.trail[(p.trailHead + len - 1) % len];
      const effectiveWidth = p.shape === "line" ? p.lineWidth * ds : p.lineWidth * 0.4 * ds;
      const effectiveAlpha = p.alpha * Math.min(ds, 1.2);

      ctx.lineCap = "round";
      if (len > 2) {
        for (let i = len - 1; i > 0; i--) {
          const progress = i / len;
          const alpha = (1 - progress) * effectiveAlpha * 0.5;
          const width = effectiveWidth * (1 - progress * 0.4);
          const ti = (p.trailHead + i) % len;
          const ti1 = (p.trailHead + i - 1) % len;
          ctx.beginPath();
          ctx.moveTo(p.trail[ti].x, p.trail[ti].y);
          ctx.lineTo(p.trail[ti1].x, p.trail[ti1].y);
          ctx.lineWidth = width;
          ctx.strokeStyle = `hsla(${p.hue},100%,${p.brightness * 0.7}%,${alpha})`;
          ctx.stroke();
        }
      }
      ctx.beginPath();
      ctx.moveTo(trailEnd.x, trailEnd.y);
      ctx.lineTo(p.x, p.y);
      ctx.lineWidth = effectiveWidth;
      ctx.strokeStyle = `hsla(${p.hue},100%,${p.brightness}%,${effectiveAlpha})`;
      ctx.stroke();

      if (p.shape !== "line") {
        const size = p.lineWidth * 1.2 * ds;
        const color = `hsla(${p.hue},100%,${p.brightness}%,${effectiveAlpha})`;
        if (p.shape === "circle") {
          ctx.beginPath();
          ctx.arc(p.x, p.y, size * 0.5, 0, Math.PI * 2);
          ctx.fillStyle = color;
          ctx.fill();
        } else if (p.shape === "star") {
          drawStar(p.x, p.y, size * 0.7, 4, p.sparkleTimer * 0.15);
          ctx.fillStyle = `hsla(${p.hue},60%,${Math.min(p.brightness + 10, 100)}%,${effectiveAlpha})`;
          ctx.fill();
        } else if (p.shape === "diamond") {
          drawDiamond(p.x, p.y, size * 0.65);
          ctx.fillStyle = color;
          ctx.fill();
        }
      }

      if (p.sparkle && p.sparkleTimer % 4 < 2) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.lineWidth * 0.8 * ds, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${p.hue},30%,95%,${effectiveAlpha * 0.9})`;
        ctx.fill();
      }
      ctx.lineCap = "butt";
    }

    function draw() {
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = "#070b18";
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = "lighter";

      for (const r of rockets) {
        for (let i = r.trail.length - 1; i > 0; i--) {
          const a = (1 - i / r.trail.length) * 0.85;
          ctx.beginPath();
          ctx.moveTo(r.trail[i].x, r.trail[i].y);
          ctx.lineTo(r.trail[i - 1].x, r.trail[i - 1].y);
          ctx.strokeStyle = `hsla(${r.hue},100%,70%,${a})`;
          ctx.lineWidth = 2.4 * (1 - (i / r.trail.length) * 0.5);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(r.x, r.y, 2.4, 0, Math.PI * 2);
        ctx.fillStyle = `hsl(${r.hue},90%,88%)`;
        ctx.fill();
      }

      for (const p of particles) drawParticle(p);

      for (const s of sparks) {
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${s.hue},100%,78%,${s.alpha})`;
        ctx.fill();
      }

      // Lingering firework sparkles that stay as sky stars
      for (const s of skyStars) drawSparklePoint(s, 1);

      ctx.globalCompositeOperation = "source-over";
    }

    let last = 0;
    function loop(now) {
      if (phase === "leaving") return;
      if (phase !== "show") {
        if (!alive && phase === "leaving") return;
        advanceSequence(now);
        if (phase === "leaving") return;
        drawSequence();
        raf = requestAnimationFrame(loop);
        return;
      }
      if (!alive) return;
      const raw = last ? Math.min(48, now - last) : 16.7;
      last = now;
      const dt = raw / (1000 / 60);
      tick(dt);
      draw();
      raf = requestAnimationFrame(loop);
    }

    resize();
    window.addEventListener("resize", resize);
    root.addEventListener("click", onActivate);
    root.addEventListener(
      "pointerdown",
      () => {
        unlockAudio();
      },
      { once: true }
    );
    skip.addEventListener("click", (ev) => {
      ev.stopPropagation();
      unlockAudio();
      if (phase === "show") beginExit();
      else leaveToCake();
    });

    // Try autoplay (often blocked until gesture; gesture unlocks)
    unlockAudio();

    if (reduce) {
      window.setTimeout(beginExit, 1200);
    } else {
      // Short opening barrage — staggered so each whistle→boom pair stays audible
      const openCount = Math.min(4, VARIANTS.length);
      for (let i = 0; i < openCount; i++) {
        window.setTimeout(() => {
          if (!alive || finished || phase !== "show") return;
          launchRocket(VARIANTS[i]);
        }, i * 200);
      }
      raf = requestAnimationFrame(loop);
      window.setTimeout(beginExit, TOTAL_MS);
    }
  } // end boot

  if (document.body) boot();
  else document.addEventListener("DOMContentLoaded", boot, { once: true });
})();
