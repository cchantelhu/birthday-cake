/**
 * Birthday intro gate — intense multi-variant fireworks (Sparkle-style:
 * https://www.sparkle.graphics/guide/fireworks.html) + pact copy.
 * Audio: CC0 sample launch whistle → boom (synth fallback). See assets/sfx/CREDITS.txt.
 * Sequence (intro-only; cake stays v3):
 *   1) fireworks shoot up
 *   2) some sparkle points stay as sky stars (same sparkle look)
 *   3) sky → Milky Way tornado/nebula (formwork-nebula spiral math)
 *   4) from bottom, stars spiral in circles → cake silhouette → hold → main
 * Cake scene stays on birthday-cake-v3 baseline (?v=116 scripts).
 */
(function () {
  function boot() {
    const FADE_MS = 1200;
    const HINT_MS = 7000;
    const TOTAL_MS = 10000;
    const LINGER_MS = 1600;
    const NEBULA_MS = 3400;
    const SPIRAL_MS = 4200;
    const HOLD_MS = 1800;
    const MAX_SKY = 420;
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
    header.style.cssText =
      "position:absolute;left:max(18px, env(safe-area-inset-left));right:max(18px, env(safe-area-inset-right));top:50%;transform:translateY(-52%);text-align:center;pointer-events:none;";

    for (const line of COPY) {
      const p = document.createElement("p");
      p.className = "font-display";
      p.style.cssText =
        "margin:0 0 0.55rem;font-family:'Playfair Display','Noto Serif SC',serif;font-style:italic;font-weight:500;font-size:clamp(22px,3.35vw,40px);letter-spacing:-0.01em;line-height:1.35;color:#fff4dd;text-shadow:0 2px 9px #17100a,0 0 28px rgba(255,205,110,0.38);";
      p.textContent = line;
      header.appendChild(p);
    }

    const closing = document.createElement("p");
    closing.style.cssText =
      "margin:1.25rem 0 0;font-family:'Playfair Display','Noto Serif SC',serif;color:#f0d9a8;font-size:clamp(14px,1.55vw,22px);letter-spacing:0.04em;line-height:1.55;text-shadow:0 2px 8px #070b18;";
    closing.textContent = CLOSING;
    header.appendChild(closing);

    const hint = document.createElement("p");
    hint.className = "shimmer";
    hint.style.cssText =
      "margin:1rem 0 0;font-size:11px;letter-spacing:0.3em;color:rgba(253,230,138,0.7);opacity:0;transition:opacity 0.7s;";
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
    let phase = "show"; // show | linger | nebula | spiral | hold | leaving
    let raf = 0;
    let spawnAcc = 0;
    let rockets = [];
    let particles = [];
    let sparks = [];
    let skyStars = []; // lingering firework sparkles that stay in the sky
    let galaxy = []; // milky-way / tornado field
    let cakeStars = []; // spiral-from-bottom → cake silhouette
    let phaseStart = 0;
    let seqNow = 0;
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

    /** Pin a firework sparkle as a lasting sky star (same sparkle look). */
    function pinSkyStar(src, force) {
      if (skyStars.length >= MAX_SKY) return false;
      if (!force && Math.random() > 0.22) return false;
      const shape = src.shape || (src.sparkle ? "star" : "circle");
      skyStars.push({
        x: src.x,
        y: src.y,
        hue: src.hue,
        brightness: src.brightness != null ? src.brightness : between(60, 90),
        size: src.lineWidth != null ? src.lineWidth * 0.9 : src.size || between(1.2, 2.4),
        shape: shape === "line" ? "star" : shape,
        sparkle: true,
        tw: Math.random() * 1000,
        alpha: Math.max(0.55, Math.min(1, src.alpha || 0.9)),
        drift: between(-0.12, 0.12),
      });
      return true;
    }

    function harvestSkyFromField(forceMore) {
      const keep = [];
      for (const p of particles) {
        const brightEnough = p.alpha > 0.18 && p.y < H * 0.78;
        if (brightEnough && pinSkyStar(p, forceMore && Math.random() < 0.45)) {
          /* harvested */
        } else if (p.alpha > 0.05) {
          keep.push(p);
        }
      }
      particles = keep;
      for (const s of sparks) {
        if (s.alpha > 0.25 && s.y < H * 0.85) pinSkyStar(s, forceMore && Math.random() < 0.35);
      }
      // Seed a few quiet sky sparkles if harvest was thin
      while (skyStars.length < Math.min(90, MAX_SKY * 0.25)) {
        skyStars.push({
          x: between(W * 0.05, W * 0.95),
          y: between(H * 0.05, H * 0.55),
          hue: between(35, 55) + (Math.random() < 0.35 ? between(180, 230) : 0),
          brightness: between(70, 95),
          size: between(1.1, 2.2),
          shape: Math.random() < 0.55 ? "star" : "diamond",
          sparkle: true,
          tw: Math.random() * 1000,
          alpha: between(0.45, 0.85),
          drift: between(-0.1, 0.1),
        });
      }
    }

    /** formwork-nebula spiral + tornado vertical stretch. */
    function buildGalaxy() {
      const count = W < 720 ? 2800 : 6200;
      const branches = 4;
      const R = Math.min(W, H) * 0.52;
      const cx = W * 0.5;
      const cy = H * 0.42;
      const insideHue = 38;
      const outsideHue = 228;
      galaxy = [];
      for (let i = 0; i < count; i++) {
        const radius = Math.pow(Math.random(), 1.35) * R;
        const branch = ((i % branches) / branches) * Math.PI * 2;
        const spin = radius * 0.95;
        const rx = Math.pow(Math.random(), 2.5) * (Math.random() < 0.5 ? 1 : -1) * 0.4 * radius;
        const ry = Math.pow(Math.random(), 2.5) * (Math.random() < 0.5 ? 1 : -1) * 0.55 * radius;
        const t = radius / R;
        galaxy.push({
          branchAng: branch + spin,
          radius0: radius,
          jitterX: rx,
          jitterY: ry,
          hue: insideHue + (outsideHue - insideHue) * t + between(-14, 14),
          size: between(0.5, 1.7) * (1.2 - t * 0.4),
          tw: Math.random() * Math.PI * 2,
          tornado: between(0.55, 1.35),
          x: cx + Math.cos(branch + spin) * radius + rx,
          y: cy + Math.sin(branch + spin) * radius * 0.55 + ry,
        });
      }
      // Pull lingering sky stars into the swirl gently (keep sparkle identity)
      for (const s of skyStars) {
        const dx = s.x - cx;
        const dy = s.y - cy;
        s.radius0 = Math.min(R, Math.hypot(dx, dy) || between(R * 0.2, R * 0.7));
        s.branchAng = Math.atan2(dy, dx);
        s.tornado = between(0.8, 1.2);
      }
    }

    function cakeTargets() {
      // Clear stacked tier rings ≈ cake silhouette (edge-weighted for readable outline)
      const cx = W * 0.5;
      const baseY = H * 0.76;
      const scale = Math.min(W, H);
      const tiers = [
        { y: baseY, r: scale * 0.22, h: scale * 0.05, n: 480, edge: 0.82 },
        { y: baseY - scale * 0.075, r: scale * 0.17, h: scale * 0.045, n: 400, edge: 0.8 },
        { y: baseY - scale * 0.14, r: scale * 0.125, h: scale * 0.04, n: 320, edge: 0.78 },
        { y: baseY - scale * 0.195, r: scale * 0.08, h: scale * 0.035, n: 240, edge: 0.75 },
        { y: baseY - scale * 0.25, r: scale * 0.028, h: scale * 0.07, n: 160, edge: 0.55 }, // candles
      ];
      const pts = [];
      // Plate ring under cake
      for (let i = 0; i < 220; i++) {
        const a = (i / 220) * Math.PI * 2;
        const rr = scale * 0.245 * (0.92 + Math.random() * 0.08);
        pts.push({
          tx: cx + Math.cos(a) * rr,
          ty: baseY + scale * 0.018 + Math.sin(a) * scale * 0.012,
          hue: between(45, 58),
          plate: true,
        });
      }
      for (const tier of tiers) {
        for (let i = 0; i < tier.n; i++) {
          const a = (i / tier.n) * Math.PI * 2 + between(-0.015, 0.015);
          const onEdge = Math.random() < tier.edge;
          const rr = onEdge
            ? tier.r * (0.9 + Math.random() * 0.1)
            : tier.r * Math.sqrt(Math.random()) * 0.85;
          pts.push({
            tx: cx + Math.cos(a) * rr,
            ty: tier.y - Math.random() * tier.h,
            hue: between(36, 52) + (Math.random() < 0.12 ? between(190, 220) : 0),
          });
        }
      }
      return pts;
    }

    function buildCakeSpiral() {
      const targets = cakeTargets();
      const pool = [];
      for (const g of galaxy) pool.push(g);
      for (const s of skyStars) pool.push(s);
      cakeStars = [];
      const n = Math.min(targets.length, W < 720 ? 1300 : 2100);
      for (let i = 0; i < n; i++) {
        const tgt = targets[i % targets.length];
        const src = pool[i % Math.max(1, pool.length)] || {};
        const startAng = between(0, Math.PI * 2);
        // Stagger starts along the bottom so rising spirals read as circles from below
        const lane = i / n;
        const startY = H + between(40, H * 0.35) + (i % 7) * 18;
        const startX = W * (0.08 + lane * 0.84);
        cakeStars.push({
          x: startX,
          y: startY,
          startX,
          startY,
          ang: startAng,
          orbit: between(Math.min(W, H) * 0.12, Math.min(W, H) * 0.48),
          rise: 0.25 + (i % 10) * 0.07,
          spins: between(3.2, 5.8),
          delay: ((i % 24) / 24) * 0.28,
          tx: tgt.tx,
          ty: tgt.ty,
          hue: src.hue != null ? src.hue : tgt.hue,
          size: src.size != null ? Math.max(0.75, src.size * 1.05) : between(0.9, 2.0),
          shape: src.shape || (Math.random() < 0.45 ? "star" : "circle"),
          sparkle: true,
          tw: Math.random() * 1000,
          alpha: 0.95,
        });
      }
      galaxy = [];
    }

    function updateSkyStars(dt) {
      for (const s of skyStars) {
        s.tw += dt;
        s.x += s.drift * dt * 0.35;
        s.y += Math.sin((s.tw + s.x) * 0.02) * 0.08 * dt;
      }
    }

    function drawSparklePoint(s, tScale) {
      const blink = s.sparkle && s.tw % 5 < 2.4;
      const a = (s.alpha != null ? s.alpha : 0.85) * (blink ? 1 : 0.72);
      const size = (s.size || 1.4) * (tScale || 1);
      const bright = s.brightness != null ? s.brightness : 78;
      const color = `hsla(${s.hue},100%,${bright}%,${a})`;
      if (s.shape === "star") {
        drawStar(s.x, s.y, size * 0.95, 4, s.tw * 0.12);
        ctx.fillStyle = `hsla(${s.hue},55%,${Math.min(bright + 12, 100)}%,${a})`;
        ctx.fill();
      } else if (s.shape === "diamond") {
        drawDiamond(s.x, s.y, size * 0.85);
        ctx.fillStyle = color;
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(s.x, s.y, size * 0.55, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
      }
      if (blink) {
        ctx.beginPath();
        ctx.arc(s.x, s.y, size * 0.95, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${s.hue},30%,96%,${a * 0.85})`;
        ctx.fill();
      }
    }

    function updateNebula(u) {
      const cx = W * 0.5;
      const cy = H * 0.42;
      const spin = u * 5.5;
      // Tornado: tighten radius + stretch vertically while spinning
      const tighten = 1 - easeInOut(u) * 0.22;
      const stretch = 0.55 + easeInOut(u) * 0.85;
      for (const g of galaxy) {
        const ang = g.branchAng + spin * g.tornado * (0.45 + g.radius0 / (Math.min(W, H) * 0.55));
        const r = g.radius0 * tighten;
        g.x = cx + Math.cos(ang) * r + g.jitterX * (1 - u * 0.7);
        g.y = cy + Math.sin(ang) * r * stretch * 0.42 + g.jitterY * (1 - u * 0.5);
        // funnel upward feel
        g.y -= easeInOut(u) * (H * 0.06) * (1 - g.radius0 / (Math.min(W, H) * 0.52));
        g.alpha = 0.4 + u * 0.45;
        g.twinkle = 0.6 + 0.4 * Math.sin(g.tw + u * 16);
      }
      for (const s of skyStars) {
        if (s.radius0 == null) continue;
        const ang = s.branchAng + spin * (s.tornado || 1) * 0.7;
        const r = s.radius0 * (1 - easeInOut(u) * 0.18);
        const tx = cx + Math.cos(ang) * r;
        const ty = cy + Math.sin(ang) * r * stretch * 0.4;
        s.x += (tx - s.x) * 0.08;
        s.y += (ty - s.y) * 0.08;
        s.tw += 1;
      }
    }

    function drawNebula() {
      // Soft nebula wash
      const g = ctx.createRadialGradient(W * 0.5, H * 0.42, 6, W * 0.5, H * 0.42, Math.min(W, H) * 0.58);
      g.addColorStop(0, "rgba(255, 214, 140, 0.18)");
      g.addColorStop(0.4, "rgba(90, 110, 220, 0.1)");
      g.addColorStop(1, "rgba(7, 11, 24, 0)");
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = "lighter";
      for (const s of galaxy) {
        const a = (s.alpha || 0.7) * (s.twinkle || 1);
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${s.hue},92%,${66 + (s.twinkle || 0) * 20}%,${a})`;
        ctx.fill();
      }
    }

    function updateCakeSpiral(u) {
      const e = Math.min(1, u);
      const cx = W * 0.5;
      for (const s of cakeStars) {
        const local = Math.max(0, Math.min(1, (e - (s.delay || 0)) / (1 - (s.delay || 0) * 0.85)));
        const travel = easeOutCubic(local);
        // Phase A: wide circular spiral rising from bottom; Phase B: settle onto cake tiers
        const spiralU = Math.min(1, travel / 0.7);
        const settleU = travel < 0.7 ? 0 : easeInOut((travel - 0.7) / 0.3);
        const ang = s.ang + spiralU * Math.PI * 2 * s.spins;
        const orbit = s.orbit * (1 - spiralU * 0.78);
        const yFrom = s.startY != null ? s.startY : H * 1.1;
        const yRise = yFrom + (s.ty - 40 - yFrom) * spiralU;
        const sx = cx + Math.cos(ang) * orbit;
        const sy = yRise + Math.sin(ang) * orbit * 0.2 * (1 - spiralU);
        s.x = sx + (s.tx - sx) * settleU;
        s.y = sy + (s.ty - sy) * settleU;
        s.alpha = 0.5 + travel * 0.5;
        s.tw += 1;
      }
      for (const s of skyStars) {
        s.alpha = Math.max(0.04, (s.alpha || 0.8) * (1 - easeInOut(e) * 0.9));
        s.tw += 1;
      }
    }

    function drawCakeSpiral() {
      ctx.globalCompositeOperation = "lighter";
      for (const s of skyStars) drawSparklePoint(s, 0.85);
      for (const s of cakeStars) drawSparklePoint(s, 1);
      ctx.globalCompositeOperation = "source-over";
    }

    function leaveToCake() {
      if (finished) return;
      finished = true;
      phase = "leaving";
      alive = false;
      if (raf) cancelAnimationFrame(raf);
      root.style.pointerEvents = "none";
      // Mount cake under the silhouette, hold a beat, then fade the gate.
      loadCakeBundle();
      window.setTimeout(() => {
        root.style.opacity = "0";
        root.setAttribute("aria-hidden", "true");
        try {
          if (masterGain && audioCtx) {
            const t = audioCtx.currentTime;
            masterGain.gain.cancelScheduledValues(t);
            masterGain.gain.setValueAtTime(Math.max(masterGain.gain.value, 0.0001), t);
            masterGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
          }
        } catch (_) {}
      }, 520);
      window.setTimeout(() => {
        try {
          root.remove();
        } catch (_) {}
        try {
          if (audioCtx) audioCtx.close();
        } catch (_) {}
      }, FADE_MS + 600);
    }

    function setPhase(next) {
      phase = next;
      phaseStart = performance.now();
    }

    /** After fireworks: linger sparkles → Milky Way tornado → bottom spiral → cake. */
    function beginExit() {
      if (finished || (phase !== "show" && phase !== "linger")) return;
      if (phase === "show") {
        for (const r of rockets) {
          if (r.voice && r.voice.stop) r.voice.stop();
          r.alive = false;
        }
        rockets = [];
        header.style.transition = "opacity 0.85s ease";
        header.style.opacity = "0";
        skip.style.opacity = "0";
        skip.style.pointerEvents = "none";

        if (reduce) {
          leaveToCake();
          return;
        }

        harvestSkyFromField(true);
        setPhase("linger");
        if (raf) cancelAnimationFrame(raf);
        raf = requestAnimationFrame(loop);
        return;
      }
    }

    function advanceSequence(now) {
      const elapsed = now - phaseStart;
      if (phase === "linger") {
        updateSkyStars(1);
        // Let residual bursts fade while sky sparkles hold
        if (elapsed > LINGER_MS * 0.35) harvestSkyFromField(false);
        particles = particles.filter((p) => {
          p.alpha -= 0.012;
          return p.alpha > 0.04;
        });
        sparks = sparks.filter((s) => {
          s.alpha -= 0.02;
          return s.alpha > 0.04;
        });
        if (elapsed >= LINGER_MS) {
          buildGalaxy();
          setPhase("nebula");
        }
        return;
      }
      if (phase === "nebula") {
        const u = Math.min(1, elapsed / NEBULA_MS);
        updateNebula(u);
        if (u >= 1) {
          buildCakeSpiral();
          setPhase("spiral");
        }
        return;
      }
      if (phase === "spiral") {
        const u = Math.min(1, elapsed / SPIRAL_MS);
        updateCakeSpiral(u);
        if (u >= 1) setPhase("hold");
        return;
      }
      if (phase === "hold") {
        for (const s of cakeStars) s.tw += 1;
        for (const s of skyStars) {
          s.alpha = Math.max(0.04, (s.alpha || 0.2) * 0.985);
          s.tw += 1;
        }
        if (elapsed >= HOLD_MS) leaveToCake();
      }
    }

    function drawSequence() {
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = "#070b18";
      ctx.fillRect(0, 0, W, H);

      if (phase === "linger") {
        ctx.globalCompositeOperation = "lighter";
        for (const p of particles) drawParticle(p);
        for (const s of sparks) {
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
          ctx.fillStyle = `hsla(${s.hue},100%,78%,${s.alpha})`;
          ctx.fill();
        }
        for (const s of skyStars) drawSparklePoint(s, 1);
        ctx.globalCompositeOperation = "source-over";
        return;
      }
      if (phase === "nebula") {
        drawNebula();
        ctx.globalCompositeOperation = "lighter";
        for (const s of skyStars) drawSparklePoint(s, 1);
        ctx.globalCompositeOperation = "source-over";
        return;
      }
      if (phase === "spiral" || phase === "hold") {
        // Warm plate glow under forming cake
        const glow = ctx.createRadialGradient(W * 0.5, H * 0.72, 4, W * 0.5, H * 0.72, Math.min(W, H) * 0.28);
        glow.addColorStop(0, "rgba(255, 210, 130, 0.16)");
        glow.addColorStop(1, "rgba(7, 11, 24, 0)");
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, W, H);
        drawCakeSpiral();
      }
    }

    function showHint() {
      if (hintShown) return;
      hintShown = true;
      hint.style.opacity = "1";
    }

    function onActivate() {
      unlockAudio();
      if (finished || phase !== "show") return;
      // First click: unlock whistle→boom audio and keep watching the show.
      // Second click (after arming): start linger → nebula → spiral → cake.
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
      updateSkyStars(dt);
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
      seqNow = now;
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
