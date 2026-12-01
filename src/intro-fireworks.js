/**
 * Birthday intro gate — intense multi-variant fireworks (Sparkle-style:
 * https://www.sparkle.graphics/guide/fireworks.html) + pact copy.
 * Audio: CC0 sample launch whistle → boom (synth fallback). See assets/sfx/CREDITS.txt.
 * Sequence (intro-only; cake stays v3) — all transitions smooth:
 *   1) fireworks shoot up (no pact copy yet)
 *   2) when gone, some sparkles stay as sky stars (cake-style diamond sparkle look, scattered)
 *   3) leftover stars slowly gather into Milky Way, then spiral into current cake particle shape
 *   4) pact copy appears after fireworks+linger, line-by-line (closing bigger); fades as Milky Way forms
 * Cake scene stays on birthday-cake-v3 baseline (?v=116 scripts).
 */
(function () {
  function boot() {
    const FADE_MS = 1400;
    const HINT_MS = 7500;
    const TOTAL_MS = 10500;
    // Stars linger first; pact copy reveals line-by-line during linger (closing bigger).
    const LINGER_MS = 6800;
    const COPY_START_MS = 1600;
    const COPY_STAGGER_MS = 950;
    const GATHER_MS = 4600;
    const CAKE_MS = 5200;
    const HOLD_MS = 1800;
    const MAX_SKY = 900;
    // Match birthday-cake-v3 particle cake constants from the R3F bundle.
    const CAKE_LA = 10.2;
    const CAKE_PP = 7.6;
    const SFX_BASE = "./assets/sfx/";
    const SFX_WHISTLE = SFX_BASE + "whistle.mp3";
    const SFX_BOOMS = [
      SFX_BASE + "boom-0.mp3",
      SFX_BASE + "boom-1.mp3",
      SFX_BASE + "boom-2.mp3",
      SFX_BASE + "boom-3.mp3",
      SFX_BASE + "boom-sp.mp3",
    ];

    const COPY = [
      "I made a little pact with the universe.",
      "It lent me every star in the sky",
      "so I could wish you a happy birthday.",
    ];
    const CLOSING = "May they all shine for you tonight.";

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
      "position:fixed;inset:0;z-index:1000;background:#070b18;transition:opacity 1.2s ease-out;opacity:1;";

    const canvas = document.createElement("canvas");
    canvas.className = "intro-canvas";
    canvas.style.cssText =
      "position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:manipulation;";
    root.appendChild(canvas);

    const veil = document.createElement("div");
    veil.style.cssText =
      "position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 42%, transparent 40%, rgba(4,6,14,0.68) 100%);";
    root.appendChild(veil);

    const header = document.createElement("header");
    header.className = "intro-greeting";
    // Pact copy starts hidden — revealed only after fireworks + lingering stars.
    header.style.cssText =
      "position:absolute;left:max(18px, env(safe-area-inset-left));right:max(18px, env(safe-area-inset-right));top:50%;transform:translateY(-52%);text-align:center;pointer-events:none;opacity:1;";

    const copyLines = [];
    for (const line of COPY) {
      const p = document.createElement("p");
      p.className = "font-display";
      p.style.cssText =
        "margin:0 0 0.55rem;font-family:'Playfair Display','Noto Serif SC',serif;font-style:italic;font-weight:500;font-size:clamp(22px,3.35vw,40px);letter-spacing:-0.01em;line-height:1.35;color:#fff4dd;text-shadow:0 2px 9px #17100a,0 0 28px rgba(255,205,110,0.38);opacity:0;transition:opacity 1.1s ease;";
      p.textContent = line;
      header.appendChild(p);
      copyLines.push(p);
    }

    const closing = document.createElement("p");
    closing.style.cssText =
      "margin:1.4rem 0 0;font-family:'Playfair Display','Noto Serif SC',serif;font-style:italic;font-weight:500;color:#fff4dd;font-size:clamp(26px,4.1vw,48px);letter-spacing:-0.01em;line-height:1.3;text-shadow:0 2px 10px #17100a,0 0 32px rgba(255,205,110,0.42);opacity:0;transition:opacity 1.15s ease;";
    closing.textContent = CLOSING;
    header.appendChild(closing);
    copyLines.push(closing);

    const hint = document.createElement("p");
    hint.className = "shimmer";
    hint.style.cssText =
      "margin:1.1rem 0 0;font-size:11px;letter-spacing:0.3em;color:rgba(253,230,138,0.7);opacity:0;transition:opacity 0.7s;";
    hint.textContent = "Click anywhere · come see your cake";
    header.appendChild(hint);

    root.appendChild(header);

    const skip = document.createElement("button");
    skip.type = "button";
    skip.textContent = "Skip ›";
    skip.style.cssText =
      "position:absolute;top:1rem;right:1rem;z-index:10;padding:0.4rem 0.9rem;border-radius:999px;border:1px solid rgba(253,230,138,0.25);background:rgba(0,0,0,0.5);color:rgba(253,230,138,0.8);font-size:12px;letter-spacing:0.2em;font-family:'Noto Serif SC',serif;cursor:pointer;backdrop-filter:blur(8px);";
    root.appendChild(skip);

    document.body.appendChild(root);

    const ctx = canvas.getContext("2d", { alpha: false });
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W = 0;
    let H = 0;
    let dpr = 1;
    let alive = true;
    let finished = false;
    let hintShown = false;
    let enterArmed = false; // first gesture unlocks audio only; second enters cake
    let phase = "show"; // show | linger | gather | cake | hold | leaving
    let raf = 0;
    let spawnAcc = 0;
    let rockets = [];
    let particles = [];
    let sparks = [];
    let skyStars = []; // leftover firework sparkles — sole actors through milky → cake
    let phaseStart = 0;
    let copyRevealStarted = false;
    let copyFadeStarted = false;
    let variantCursor = 0;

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
      window.__BIRTHDAY_INTRO_DONE = true;
      for (const src of CAKE_SCRIPTS) {
        const s = document.createElement("script");
        s.type = "module";
        if (src.includes("index-CZPyPNxJ")) s.crossOrigin = "anonymous";
        s.src = src;
        document.body.appendChild(s);
      }
    }

    function easeInOut(t) {
      return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    }

    function easeOutCubic(t) {
      return 1 - Math.pow(1 - t, 3);
    }

    /** Cake-style diamond sparkle point (matches v3 warm glitter look). */
    function makeCakeStyleStar(x, y, hueHint) {
      const warm = Math.random() < 0.78;
      return {
        x,
        y,
        hue: warm ? between(38, 52) : hueHint != null ? hueHint : between(200, 230),
        brightness: between(78, 96),
        size: between(1.15, 2.55),
        shape: Math.random() < 0.62 ? "diamond" : "star",
        sparkle: true,
        tw: Math.random() * 1000,
        alpha: between(0.62, 0.95),
        driftX: between(-0.08, 0.08),
        driftY: between(-0.05, 0.05),
        // morph bookkeeping (filled later)
        gx: x,
        gy: y,
        cx: x,
        cy: y,
        branchAng: 0,
        radius0: 0,
        tornado: 1,
        spinPhase: Math.random() * Math.PI * 2,
      };
    }

    /** Pin a firework remnant as a lasting sky star (cake sparkle look). */
    function pinSkyStar(src, force) {
      if (skyStars.length >= MAX_SKY) return false;
      if (!force && Math.random() > 0.34) return false;
      const s = makeCakeStyleStar(src.x, src.y, src.hue);
      if (src.lineWidth) s.size = Math.max(1.1, Math.min(2.8, src.lineWidth * 1.05));
      s.alpha = Math.max(0.6, Math.min(1, src.alpha || 0.9));
      skyStars.push(s);
      return true;
    }

    function harvestSkyFromField(forceMore) {
      const keep = [];
      for (const p of particles) {
        const ok = p.alpha > 0.12;
        if (ok && pinSkyStar(p, forceMore || Math.random() < 0.55)) {
          /* harvested into sky */
        } else if (p.alpha > 0.04) {
          keep.push(p);
        }
      }
      particles = keep;
      const keepSparks = [];
      for (const s of sparks) {
        if (s.alpha > 0.15 && pinSkyStar(s, forceMore || Math.random() < 0.4)) {
          /* harvested */
        } else if (s.alpha > 0.04) {
          keepSparks.push(s);
        }
      }
      sparks = keepSparks;
      // Scatter extras across the whole sky so leftovers feel everywhere (still sparkle points, not a texture).
      if (forceMore) {
        const want = Math.min(MAX_SKY, W < 720 ? 420 : 720);
        while (skyStars.length < want) {
          skyStars.push(
            makeCakeStyleStar(between(0, W), between(0, H), between(38, 52))
          );
        }
      }
    }

    /** formwork-nebula spiral targets for leftover stars (no premade nebula plate). */
    function assignMilkyTargets() {
      const branches = 4;
      const R = Math.min(W, H) * 0.48;
      const cx = W * 0.5;
      const cy = H * 0.44;
      for (let i = 0; i < skyStars.length; i++) {
        const s = skyStars[i];
        const radius = Math.pow((i + 0.5) / skyStars.length, 0.85) * R * (0.55 + Math.random() * 0.45);
        const branch = ((i % branches) / branches) * Math.PI * 2;
        const spin = radius * 0.95;
        const rx = Math.pow(Math.random(), 2.4) * (Math.random() < 0.5 ? 1 : -1) * 0.36 * radius;
        const ry = Math.pow(Math.random(), 2.4) * (Math.random() < 0.5 ? 1 : -1) * 0.28 * radius;
        const ang = branch + spin;
        s.branchAng = ang;
        s.radius0 = radius;
        s.tornado = between(0.75, 1.35);
        s.gx = cx + Math.cos(ang) * radius + rx;
        s.gy = cy + Math.sin(ang) * radius * 0.58 + ry;
        s.spinPhase = Math.random() * Math.PI * 2;
        // Shift hue gently toward milky gold/blue while keeping sparkle identity
        if (Math.random() < 0.45) s.hue = between(36, 48);
        else if (Math.random() < 0.35) s.hue = between(210, 235);
      }
    }

    /** Project birthday-cake-v3 particle cake positions into screen space. */
    function sampleCakePoint() {
      // Same la/pp tier radii as birthday-cake-v3 particle tree.
      const F = Math.random() * CAKE_LA - CAKE_LA / 2;
      const t = (F + CAKE_LA / 2) / CAKE_LA;
      const radMul =
        t < 0.3 ? 1.05 : t < 0.55 ? 0.82 : t < 0.78 ? 0.62 : t < 0.9 ? 0.32 : 0.17;
      // Prefer shell points so the 2D silhouette reads as stacked tiers.
      const shell = Math.random() < 0.72;
      const X = CAKE_PP * radMul * (shell ? 0.88 + 0.12 * Math.random() : Math.sqrt(Math.random()) * 0.82);
      const te = Math.random() * Math.PI * 2;
      const x3 = Math.cos(te) * X;
      const y3 = F;
      const z3 = Math.sin(te) * X;
      const scale = Math.min(W, H) * 0.031;
      const cx = W * 0.5;
      const cy = H * 0.66;
      const persp = 1 + z3 * 0.014;
      return {
        cx: cx + x3 * scale * persp,
        cy: cy - y3 * scale,
        depth: z3,
      };
    }

    function assignCakeTargets() {
      for (const s of skyStars) {
        const p = sampleCakePoint();
        s.cx = p.cx;
        s.cy = p.cy;
        s.cakeDepth = p.depth;
        s.spinPhase = Math.random() * Math.PI * 2;
        s.spins = between(1.8, 3.6);
        // Warm cake palette like v3 primary/secondary (#ffd98a / #ffce7a)
        if (Math.random() < 0.88) {
          s.hue = between(38, 48);
          s.brightness = between(70, 86);
        } else {
          s.hue = between(42, 52);
          s.brightness = between(78, 90);
        }
      }
    }

    function startCopyReveal() {
      if (copyRevealStarted) return;
      copyRevealStarted = true;
      copyLines.forEach((el, i) => {
        window.setTimeout(() => {
          if (copyFadeStarted || finished) return;
          el.style.opacity = "1";
        }, 280 + i * COPY_STAGGER_MS);
      });
    }

    function fadeCopyAway() {
      if (copyFadeStarted) return;
      copyFadeStarted = true;
      copyLines.forEach((el) => {
        el.style.transition = "opacity 1.4s ease";
        el.style.opacity = "0";
      });
      hint.style.opacity = "0";
    }

    function updateSkyIdle(dt) {
      for (const s of skyStars) {
        s.tw += dt;
        s.x += (s.driftX || 0) * dt;
        s.y += (s.driftY || 0) * dt;
      }
    }

    /** Cake-like diamond/star sparkle (same family as cake glittering points). */
    function drawSparklePoint(s) {
      const flash = 0.55 + 0.45 * Math.max(0, Math.sin(s.tw * 0.35 + s.x * 0.01));
      const blink = s.sparkle && (s.tw + s.x) % 6.2 < 2.1;
      const a = (s.alpha != null ? s.alpha : 0.85) * (blink ? 1 : 0.72) * (0.78 + flash * 0.22);
      const size = s.size || 1.5;
      // Keep gold readable on additive blend (pure white wash reads as snow, not cake glitter).
      const bright = Math.min(78, s.brightness != null ? s.brightness : 74);
      const sat = 100;
      const hue = s.hue != null ? s.hue : 42;
      if (s.shape === "diamond" || s.shape === "star") {
        if (s.shape === "star") drawStar(s.x, s.y, size * 0.95, 4, s.tw * 0.11);
        else drawDiamond(s.x, s.y, size * 0.9);
        ctx.fillStyle = `hsla(${hue},${sat}%,${bright}%,${a})`;
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(s.x, s.y, size * 0.5, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${hue},${sat}%,${bright}%,${a})`;
        ctx.fill();
      }
      if (blink) {
        ctx.beginPath();
        ctx.arc(s.x, s.y, size * (0.45 + flash * 0.4), 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${hue},70%,88%,${a * 0.55})`;
        ctx.fill();
      }
    }

    function updateGather(u) {
      const cx = W * 0.5;
      const cy = H * 0.44;
      const spin = easeInOut(u) * 3.2;
      const pull = easeInOut(u);
      for (const s of skyStars) {
        const ang = s.branchAng + spin * s.tornado + s.spinPhase * 0.15;
        const r = s.radius0 * (1 - pull * 0.08);
        const tx = cx + Math.cos(ang) * r;
        const ty = cy + Math.sin(ang) * r * (0.55 + pull * 0.12);
        // Smooth blend from free position → swirling milky path → assigned galaxy seat
        const gx = s.gx * (1 - pull * 0.35) + tx * (pull * 0.35);
        const gy = s.gy * (1 - pull * 0.35) + ty * (pull * 0.35);
        const mix = 0.045 + pull * 0.08;
        s.x += (gx - s.x) * mix;
        s.y += (gy - s.y) * mix;
        s.tw += 1;
        s.alpha = Math.min(1, 0.55 + pull * 0.4);
      }
    }

    function updateCakeMorph(u) {
      const e = easeInOut(Math.min(1, u));
      for (const s of skyStars) {
        // Continuous spiral from milky seat (gx,gy) into cake particle target (cx,cy).
        const ang = s.spinPhase + e * Math.PI * 2 * (s.spins || 2.4);
        const orbit0 = Math.hypot(s.gx - s.cx, s.gy - s.cy);
        const orbit = orbit0 * (1 - e) * 0.85;
        const spiralX = s.cx + Math.cos(ang) * orbit;
        const spiralY = s.cy + Math.sin(ang) * orbit * 0.42;
        const tx = spiralX * (1 - e) + s.cx * e;
        const ty = spiralY * (1 - e) + s.cy * e;
        const mix = 0.06 + e * 0.14;
        s.x += (tx - s.x) * mix;
        s.y += (ty - s.y) * mix;
        s.tw += 1;
        s.alpha = 0.72 + e * 0.28;
      }
    }

    function leaveToCake() {
      if (finished) return;
      finished = true;
      phase = "leaving";
      alive = false;
      if (raf) cancelAnimationFrame(raf);
      root.style.pointerEvents = "none";
      fadeCopyAway();
      loadCakeBundle();
      // Soft crossfade — keep silhouette briefly so handoff isn't a hard cut.
      window.setTimeout(() => {
        root.style.transition = "opacity 1.35s ease";
        root.style.opacity = "0";
        root.setAttribute("aria-hidden", "true");
        try {
          if (masterGain && audioCtx) {
            const t = audioCtx.currentTime;
            masterGain.gain.cancelScheduledValues(t);
            masterGain.gain.setValueAtTime(Math.max(masterGain.gain.value, 0.0001), t);
            masterGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
          }
        } catch (_) {}
      }, 680);
      window.setTimeout(() => {
        try {
          root.remove();
        } catch (_) {}
        try {
          if (audioCtx) audioCtx.close();
        } catch (_) {}
      }, FADE_MS + 900);
    }

    function setPhase(next) {
      phase = next;
      phaseStart = performance.now();
    }

    /** Fireworks done → linger stars → copy → milky gather → cake morph (smooth). */
    function beginExit() {
      if (finished || phase !== "show") return;
      for (const r of rockets) {
        if (r.voice && r.voice.stop) r.voice.stop();
        r.alive = false;
      }
      rockets = [];
      skip.style.transition = "opacity 0.6s ease";
      skip.style.opacity = "0";
      skip.style.pointerEvents = "none";
      // Keep the early "click" hint from overlapping later star/cake phases.
      hint.style.transition = "none";
      hint.style.opacity = "0";
      hint.style.visibility = "hidden";
      hintShown = true; // prevent late HINT_MS timeout from bringing it back

      if (reduce) {
        leaveToCake();
        return;
      }

      harvestSkyFromField(true);
      setPhase("linger");
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(loop);
    }

    function advanceSequence(now) {
      const elapsed = now - phaseStart;
      if (phase === "linger") {
        updateSkyIdle(1);
        if (elapsed > LINGER_MS * 0.25) harvestSkyFromField(false);
        // Soft residual firework fade (no cut)
        for (const p of particles) p.alpha -= 0.008;
        particles = particles.filter((p) => p.alpha > 0.03);
        for (const s of sparks) s.alpha -= 0.015;
        sparks = sparks.filter((s) => s.alpha > 0.03);
        if (elapsed >= COPY_START_MS) startCopyReveal();
        if (elapsed >= LINGER_MS) {
          assignMilkyTargets();
          setPhase("gather");
        }
        return;
      }
      if (phase === "gather") {
        const u = Math.min(1, elapsed / GATHER_MS);
        // Fade pact words as Milky Way forms
        if (u > 0.18) fadeCopyAway();
        updateGather(u);
        if (u >= 1) {
          assignCakeTargets();
          // Snapshot milky seats as spiral origins for continuity
          for (const s of skyStars) {
            s.gx = s.x;
            s.gy = s.y;
          }
          setPhase("cake");
        }
        return;
      }
      if (phase === "cake") {
        const u = Math.min(1, elapsed / CAKE_MS);
        updateCakeMorph(u);
        if (u >= 1) setPhase("hold");
        return;
      }
      if (phase === "hold") {
        for (const s of skyStars) s.tw += 1;
        if (elapsed >= HOLD_MS) leaveToCake();
      }
    }

    function drawSequence() {
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = "#070b18";
      ctx.fillRect(0, 0, W, H);

      if (phase === "gather") {
        // Soft atmospheric wash only — not a nebula texture plate
        const g = ctx.createRadialGradient(W * 0.5, H * 0.44, 4, W * 0.5, H * 0.44, Math.min(W, H) * 0.5);
        g.addColorStop(0, "rgba(255, 214, 140, 0.1)");
        g.addColorStop(0.55, "rgba(70, 90, 180, 0.05)");
        g.addColorStop(1, "rgba(7, 11, 24, 0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      } else if (phase === "cake" || phase === "hold") {
        const glow = ctx.createRadialGradient(W * 0.5, H * 0.68, 4, W * 0.5, H * 0.68, Math.min(W, H) * 0.3);
        glow.addColorStop(0, "rgba(255, 210, 130, 0.14)");
        glow.addColorStop(1, "rgba(7, 11, 24, 0)");
        ctx.fillStyle = glow;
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
      for (const s of skyStars) drawSparklePoint(s);
      ctx.globalCompositeOperation = "source-over";
    }

    function showHint() {
      if (hintShown || finished || phase !== "show") return;
      hintShown = true;
      hint.style.opacity = "0.85";
    }

    function onActivate() {
      unlockAudio();
      if (finished) return;
      if (phase !== "show") return;
      // First click: unlock whistle→boom audio and keep watching the show.
      // Second click: start linger → copy → milky → cake.
      if (!enterArmed) {
        enterArmed = true;
        showHint();
        return;
      }
      beginExit();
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
      // Intense show: frequent multi-rocket volleys
      spawnAcc += dt;
      const spawnEvery = 9;
      const maxRockets = 14;
      if (spawnAcc > spawnEvery && rockets.length < maxRockets) {
        spawnAcc = 0;
        const volley = Math.random() < 0.55 ? 2 : Math.random() < 0.75 ? 3 : 1;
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
      updateSkyIdle(dt);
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
      beginExit();
    });

    // Try autoplay (often blocked until gesture; gesture unlocks)
    unlockAudio();

    if (reduce) {
      showHint();
      window.setTimeout(beginExit, 1600);
    } else {
      // Opening barrage — staggered so each whistle→boom pair stays audible
      const openCount = Math.min(6, VARIANTS.length);
      for (let i = 0; i < openCount; i++) {
        window.setTimeout(() => {
          if (!alive || finished || phase !== "show") return;
          launchRocket(VARIANTS[i]);
        }, i * 220);
      }
      raf = requestAnimationFrame(loop);
      window.setTimeout(showHint, HINT_MS);
      window.setTimeout(beginExit, TOTAL_MS);
    }
  } // end boot

  if (document.body) boot();
  else document.addEventListener("DOMContentLoaded", boot, { once: true });
})();
