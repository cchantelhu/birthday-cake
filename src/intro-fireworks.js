/**
 * Birthday intro gate — Sparkle-style fireworks + one continuous lead star.
 * Audio: CC0 sample launch whistle → boom only (silent if decode fails). See assets/sfx/CREDITS.txt.
 * Sequence (intro-only; cake stays v3):
 *   1) short fireworks; last burst sparks fade; ONE bright diamond lead spark
 *   2) pact lines (shiny italic serif); lead traces a heart around the text with
 *      a golden sparkle trail for the full four-sentence hold
 *   3) heart closes at top cleft; lead parks as galaxy center; stars rotate then
 *      contract (time-based) toward candle tip with whole-galaxy nudge → ignite
 *   4) real cake prepped during intro; settle destinations = ACTUAL InstancedMesh
 *      particle seats from that v3 instance (outer arm → widest tier first;
 *      remaining sweep up; pick up gold + diamond glints; lead settles TOP last)
 *   5) star touches candle tip → diamond flash → staggered cake illuminate;
 *      greeting + controls fade in after illumination — no frozen hold/timer handoff.
 * Cake scene stays on birthday-cake-v3 baseline (?v=116 scripts; focus centering may bump cache).
 */
(function () {
  function boot() {
    const FADE_MS = 1400;
    const TOTAL_MS = 5600; // short fireworks show
    const LINE_FADE_MS = 520;
    const LINE_HOLD_MS = 4000;
    const LINE_HOLD_FINAL_MS = 3500;
    const LINE_MOVE_MS = 900;
    const LINE_FS_REGULAR = 25;
    const LINE_FS_FINAL = 29;
    const GALAXY_GROW_MS = 5200;
    const SETTLE_MS = 7200;
    const GALAXY_HOLD_MS = 1600; // rotate around parked lead before contraction
    const SPIRAL_IN_MS = 1800; // galaxy collapse toward candle (~1.5–2s)
    const IGNITE_OVERLAP_MS = 450; // keep sparkles moving into candle ignition
    const CANDLE_HOLD_MS = 400;
    const ILLUMINATE_MS = 2000; // particle-height reveal after candle solo
    const IGNITE_MS = CANDLE_HOLD_MS + ILLUMINATE_MS;
    const LEAD_SPEED = 78; // px/s — constant along the journey spline (post-heart)
    const LEAD_APPROACH_ARC = 0.12; // final arc fraction eases toward candle
    // Heart closes at top cleft exactly when the final sentence hold ends.
    const HEART_COMPLETE_MS =
      (4 - 1) * (LINE_MOVE_MS + LINE_HOLD_MS + LINE_FADE_MS) +
      LINE_MOVE_MS +
      LINE_HOLD_FINAL_MS;
    const HEART_FADE_MS = 800; // dissolve completed heart while galaxy forms (~0.6–0.8s)
    const MAX_SKY = 680;
    const MAX_TRAIL = 110;
    const HEART_SAMPLES = 168; // framerate-independent heart outline glitter
    const HANDOFF_WATCHDOG_MS = 120000;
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

    // Pact lines — regular DOM text beside the lead star (closing bigger).
    const LINES = [
      { text: "I made a little pact with the universe." },
      { text: "It lent me every star in the sky" },
      { text: "so I could wish you a happy birthday." },
      { text: "May they all shine for you tonight." },
    ];

    // Cake scripts pinned to birthday-cake-v3 / post-PR#48 cache tags.
    // index bundle bumped for world-space selected wish-frame focus (vs rotating parent).
    const CAKE_SCRIPTS = [
      "./src/wish-frames.js?v=121",
      "./assets/index-CZPyPNxJ.js?v=136",
      "./src/wish-layer.js?v=124",
    ];
    const MUSIC_URL = "./audio/happy-birthday-acoustic-guitar.mp3";
    // First audible guitar sample sits ~0.333s into the file (leading silence).
    const MUSIC_AUDIBLE_START = 0.333;
    const MEDIAPIPE_SCRIPTS = [
      "./mediapipe/control_utils/control_utils.js",
      "./mediapipe/drawing_utils/drawing_utils.js",
      "./mediapipe/hands/hands.js",
    ];
    // Real MediaPipe deps (~16MB) — prefetch during fireworks; never auto-open camera.
    const MEDIAPIPE_ASSETS = [
      "./mediapipe/hands/hands_solution_simd_wasm_bin.js",
      "./mediapipe/hands/hands_solution_simd_wasm_bin.wasm",
      "./mediapipe/hands/hands_solution_packed_assets_loader.js",
      "./mediapipe/hands/hands_solution_packed_assets.data",
      "./mediapipe/hands/hand_landmark_full.tflite",
      "./mediapipe/hands/hands.binarypb",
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

    // Hide birthday HUD/controls while cake warms; cake itself is toggled via scene refs
    // (particle colors / object.visible) — no whole-canvas brightness or CSS masks.
    const handoffStyle = document.createElement("style");
    handoffStyle.id = "intro-handoff-style";
    handoffStyle.textContent =
      "html.intro-cake-warming #root button," +
      "html.intro-cake-warming #root h1," +
      "html.intro-cake-warming #root .absolute.pointer-events-none," +
      "html.intro-cake-warming #root [class*='z-10']," +
      "html.intro-cake-warming .island-accent," +
      "html.intro-cake-dimming #root button," +
      "html.intro-cake-dimming #root h1," +
      "html.intro-cake-dimming #root .absolute.pointer-events-none," +
      "html.intro-cake-dimming #root [class*='z-10']," +
      "html.intro-cake-dimming .island-accent," +
      "html.intro-cake-igniting #root button," +
      "html.intro-cake-igniting #root h1," +
      "html.intro-cake-igniting #root .absolute.pointer-events-none," +
      "html.intro-cake-igniting #root [class*='z-10']," +
      "html.intro-cake-igniting .island-accent{" +
      "opacity:0!important;visibility:hidden!important;pointer-events:none!important;}" +
      "html.intro-cake-ready #root button," +
      "html.intro-cake-ready #root .absolute.pointer-events-none," +
      "html.intro-cake-ready #root [class*='z-10']," +
      "html.intro-cake-ready .island-accent{" +
      "visibility:visible!important;pointer-events:auto!important;" +
      "transition:opacity 1.15s ease!important;}" +
      /* Warm ivory base always legible; one champagne sheen sweep per sentence (reactbits-style). */
      "@keyframes intro-shiny-sweep{" +
      "0%{background-position:100% center}" +
      "100%{background-position:0% center}}" +
      "#intro-pact-line{" +
      "white-space:nowrap;max-width:none;" +
      "color:#f3ebd6;" +
      "background-image:linear-gradient(115deg,#f3ebd6 0%,#f3ebd6 40%,#fffaf0 49%,#ffffff 50%,#fffaf0 51%,#f3ebd6 60%,#f3ebd6 100%);" +
      "background-size:200% 100%;background-repeat:no-repeat;background-position:100% center;" +
      "-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;" +
      "filter:drop-shadow(0 0 22px rgba(255,210,140,0.28)) drop-shadow(0 2px 14px rgba(0,0,0,0.5));}" +
      "#intro-pact-line.intro-shiny-run{" +
      "animation:intro-shiny-sweep 2.6s cubic-bezier(0.4,0,0.2,1) 1 forwards;}";
    document.head.appendChild(handoffStyle);

    const veil = document.createElement("div");
    veil.style.cssText =
      "position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 42%, transparent 40%, rgba(4,6,14,0.68) 100%);";
    root.appendChild(veil);

    const header = document.createElement("div");
    header.style.cssText =
      "position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;padding:1.5rem;z-index:5;";
    const lineEl = document.createElement("p");
    lineEl.id = "intro-pact-line";
    lineEl.style.cssText =
      "margin:0;text-align:center;font-family:'Playfair Display',Georgia,serif;font-style:italic;font-weight:500;" +
      "opacity:0;transform:translateY(8px);transition:opacity 0.55s ease,transform 0.55s ease;line-height:1.2;letter-spacing:0.01em;";
    header.appendChild(lineEl);
    root.appendChild(header);

    function placePactTextInHeart() {
      const g = heartGeom || computeHeartGeom();
      // Parametric heart is widest near y_math≈6 (lobes). Sit a touch lower for cleft clearance.
      const lobeY = g.cy - 4.2 * g.sy;
      const dy = lobeY - H * 0.5;
      header.style.paddingBottom = "0px";
      header.style.paddingTop = "0px";
      lineEl.style.marginTop = Math.round(dy) + "px";
    }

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
    let phase = "show";
    let raf = 0;
    let spawnAcc = 0;
    let rockets = [];
    let particles = [];
    let sparks = [];
    let skyStars = [];
    let leadStar = null;
    let trail = []; // thin trail behind the one lead star
    let heartTrail = []; // persistent golden sparkles revealing the heart outline
    let heartFadeStart = 0; // performance.now when heart→galaxy dissolve begins
    let heartFadeMul = 1; // 1 → 0 over HEART_FADE_MS while galaxy forms
    let heartFadeU = 0; // eased 0→1 progress (capped per frame for low-FPS)
    let phaseStart = 0;
    let wordsPhaseStart = 0;
    let wordIndex = 0;
    let wordSub = "in"; // in | hold | out
    let lineShownAt = 0;
    let heartGeom = null; // { cx, cy, sx, sy, innerW }
    let pathMode = "heart"; // "heart" | "parked" after heart close (no journey arc)
    let settleAssigned = false;
    let settleStart = 0;
    let spiralCollapseStarted = false;
    let spiralCollapseElapsed = 0;
    let spiralCollapseStartedAt = 0;
    let spiralCollapseStartFrac = 0; // unused (kept for probe compat)
    let galaxyHomeCx = 0; // galaxy center when contraction starts
    let galaxyHomeCy = 0;
    let galaxyHoldElapsed = 0; // time spinning around parked lead before collapse
    let handoffWatch = 0;
    let lastPhaseChangeAt = performance.now();
    let lastPhaseSeen = phase;
    let lastPaintAt = performance.now();
    let hiddenAt = 0;
    let cakeScriptsInjected = false;
    let cakePrepScheduled = false;
    let cakeReady = false;
    let cakeReadyFrames = 0;
    let cakeLoopSuspended = false;
    let cakeLoopRestored = false;
    let veilAlpha = 1;
    let galaxySpin = 0;
    let galaxyCx = 0;
    let galaxyCy = 0;
    let galaxyAspectY = 0.58; // elliptical V/H scale (viewport-adaptive)
    let liveTargets = null;
    let lastGalaxyNow = 0;
    let lastTargetAttempt = 0;
    let motionElapsed = 0; // capped seconds for galaxy/settle (survives GL hitches)
    let galaxyFrames = 0;
    let settleFrames = 0;
    let variantCursor = 0;
  // show → words → galaxy → settle → ignite → leaving
    let motionPath = [];
    let pathTable = [];
    let pathTotalArc = 1;
    let leadArc = 0;
    let leadArcAtResize = 0;
    let igniteFlash = 0;
    let igniteProgress = 0;
    let candleTip = null;
    let cakeSceneRefs = null;
    let r3fStore = null;
    let candleDimmed = false;
    let controlsRevealed = false;
    let igniteCompleted = false;
    let cakeHidden = false;
    let particleLitState = null; // { cloud, colors, ys, minY, maxY }
    let decorHidden = [];
    let _tmpVec3 = null;

    installFiberCaptureHook();

    // Lightweight phase probe for empty-cache debugging (no secrets).
    Object.defineProperty(window, "__introHeart", {
      configurable: true,
      get() {
        const line = document.getElementById("intro-pact-line");
        return {
          pathMode,
          heartTrail: heartTrail.length,
          heartSamples: HEART_SAMPLES,
          heartFadeMul,
          prog: phase === "words" ? heartProgressAt(performance.now()) : null,
          wordIndex,
          wordSub,
          fontSize: line ? line.style.fontSize : null,
          lineText: line ? line.textContent : null,
          lineOpacity: line ? line.style.opacity : null,
          shiny: line ? line.classList.contains("intro-shiny-run") : false,
          scrollWidth: line ? line.scrollWidth : null,
          clientWidth: line ? line.clientWidth : null,
          innerW: heartGeom ? heartGeom.innerW : null,
        };
      },
    });
    Object.defineProperty(window, "__introPhase", {
      configurable: true,
      get() {
        let alphaMin = 1;
        let alphaSum = 0;
        let visible = 0;
        let absorbed = 0;
        const tones = { champagne: 0, warmGold: 0, ivory: 0, warmWhite: 0, other: 0 };
        let brilliant = 0;
        for (const s of skyStars) {
          if (s.absorbed) {
            absorbed += 1;
            continue;
          }
          const a = s.alpha != null ? s.alpha : 1;
          if (a < alphaMin) alphaMin = a;
          alphaSum += a;
          if (a >= 0.04) visible += 1;
          const t = s.tone || "other";
          if (tones[t] != null) tones[t] += 1;
          else tones.other += 1;
          if (s.flashTier === "brilliant") brilliant += 1;
        }
        const liveN = skyStars.length - absorbed;
        const spiralU =
          spiralCollapseStarted && phase === "settle"
            ? Math.min(1, (spiralCollapseElapsed * 1000) / SPIRAL_IN_MS)
            : phase === "ignite"
              ? 1
              : 0;
        return {
          phase,
          pathMode,
          wordSub,
          wordIndex,
          sky: skyStars.length,
          skyAbsorbed: absorbed,
          skyVisible: visible,
          skyAlphaMin: liveN ? alphaMin : 0,
          skyAlphaAvg: liveN ? alphaSum / liveN : 0,
          skyTones: tones,
          skyBrilliant: brilliant,
          trail: trail.length,
          settleAssigned,
          spiralCollapseStarted,
          spiralU,
          galaxyCx,
          galaxyCy,
          galaxyHoldElapsed,
          cakeReady,
          cakeReadySource: window.__cakeReadySource || null,
          cakeLoopSuspended,
          frameloop: window.__cakeFrameloop || null,
          tip: candleTip
            ? { x: candleTip.x, y: candleTip.y, fallback: !!candleTip.fallback }
            : null,
          lead: leadStar
            ? {
                x: leadStar.x,
                y: leadStar.y,
                r: leadStar.r,
                alpha: leadStar.alpha,
                brightness: leadStar.brightness,
                absorbCount: leadStar.absorbCount || 0,
                settled: leadStar.settled,
              }
            : null,
        };
      },
    });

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

    // ——— Web Audio: CC0 sample whistle→boom (synth bridge while loading / failed) ———
    let audioCtx = null;
    let masterGain = null;
    let audioUnlocked = false;
    let activeWhistles = 0;
    const MAX_WHISTLES = 5;
    let sharedNoise = null;
    let whistleBuf = null;
    let boomBufs = [];
    // idle → loading → ready | failed. Never synth while recordings are still loading.
    let sfxLoadState = "idle";
    const activeSfxSources = new Set();
    // Acoustic guitar: preload early; cue at heart/first sentence (not cake load).
    let musicEl = null;
    let musicCueStarted = false;
    let musicWanted = true;
    let musicListenersBound = false;
    let musicLoopGuardBound = false;
    let gesturePreloadStarted = false;
    let secondaryPrefetchStarted = false;

    function setMusicState(state) {
      window.__birthdayMusicState = state;
    }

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

    function musicSrcMatches(el, url) {
      if (!el) return false;
      const cur = el.currentSrc || el.src || "";
      if (!cur) return false;
      try {
        return new URL(cur, location.href).pathname.endsWith(
          new URL(url, location.href).pathname
        );
      } catch (_) {
        return String(cur).indexOf("happy-birthday-acoustic-guitar") !== -1;
      }
    }

    let musicBlobUrl = null;
    let musicFetchStarted = false;

    /** Skip leading file silence so the first note lands with the heart cue. */
    function snapMusicToAudibleStart(el, force) {
      if (!el) return;
      const t = el.currentTime || 0;
      if (!force && t >= MUSIC_AUDIBLE_START - 0.02) return;
      try {
        if (el.readyState >= 1) el.currentTime = MUSIC_AUDIBLE_START;
      } catch (_) {}
    }

    function markMusicAudible(el) {
      const ok = !!(el && !el.paused && !el.ended && !el.muted);
      window.__birthdayMusicPlaying = ok;
      if (ok) setMusicState("playing");
      else if (el && el.paused && musicCueStarted && musicWanted) setMusicState("blocked");
      return ok;
    }

    function bindMusicLoopGuard(el) {
      if (!el || musicLoopGuardBound) return;
      musicLoopGuardBound = true;
      // HTMLMediaElement.loop restarts at 0; jump past leading silence each wrap.
      el.addEventListener("timeupdate", () => {
        if (!musicCueStarted || !musicWanted || el.paused) return;
        if (el.currentTime < MUSIC_AUDIBLE_START - 0.02) {
          snapMusicToAudibleStart(el, true);
        }
      });
    }

    function ensureMusicEl() {
      if (musicEl) return musicEl;
      if (window.__birthdayAudio instanceof HTMLAudioElement) {
        musicEl = window.__birthdayAudio;
      } else {
        musicEl = new Audio();
        musicEl.crossOrigin = "anonymous";
        musicEl.loop = true;
        musicEl.preload = "auto";
        window.__birthdayAudio = musicEl;
      }
      musicEl.loop = true;
      musicEl.preload = "auto";
      bindMusicLoopGuard(musicEl);
      // Prefer blob URL (seamless loop without Range); fall back to file URL.
      const preferred = musicBlobUrl || MUSIC_URL;
      const hasPreferred = musicSrcMatches(musicEl, preferred);
      const hasFile = musicSrcMatches(musicEl, MUSIC_URL);
      if (!hasPreferred && !hasFile) {
        musicEl.src = preferred;
        // Avoid load() when the element already has a usable buffer / is live.
        if (musicEl.paused && (musicEl.readyState || 0) < 2) {
          try {
            musicEl.load();
          } catch (_) {}
        }
      }
      window.__birthdayAudio = musicEl;
      return musicEl;
    }

    function preloadMusic() {
      try {
        ensureMusicEl();
      } catch (_) {}
      if (musicFetchStarted || musicBlobUrl) return;
      musicFetchStarted = true;
      fetch(MUSIC_URL)
        .then((r) => {
          if (!r.ok) throw new Error("music fetch");
          return r.blob();
        })
        .then((blob) => {
          musicBlobUrl = URL.createObjectURL(blob);
          window.__birthdayMusicBlob = musicBlobUrl;
          const el = ensureMusicEl();
          const wasPlaying = el && !el.paused;
          const t = el ? el.currentTime : 0;
          // Only swap to blob before playback starts — avoids audible restart.
          // Never call load() while playing; never interrupt after the heart cue.
          if (el && wasPlaying) {
            window.__birthdayMusicBlob = musicBlobUrl;
          } else if (el && el.paused && t < 0.05 && !musicCueStarted) {
            if (!musicSrcMatches(el, musicBlobUrl)) {
              el.src = musicBlobUrl;
              if ((el.readyState || 0) < 2) {
                try {
                  el.load();
                } catch (_) {}
              }
            }
          } else if (el && el.paused && !musicCueStarted) {
            if (!musicSrcMatches(el, musicBlobUrl)) {
              el.src = musicBlobUrl;
            }
          }
        })
        .catch(() => {
          musicFetchStarted = false;
        });
    }

    function tryPlayMusic() {
      if (!musicWanted || !musicCueStarted) return;
      const el = ensureMusicEl();
      if (!el) return;
      window.__birthdayMusicWanted = true;
      setMusicState(el.readyState < 2 ? "buffering" : "requested");
      // Cake analyser graph (if mounted) owns element output — resume it too.
      const cakeCtx = window.__birthdayAudioCtx;
      if (cakeCtx && cakeCtx.state === "suspended") {
        setMusicState("suspended");
        cakeCtx.resume().catch(() => {});
      }
      if (el.muted) {
        // Muted unlock fallback is not audible success; wait for gesture unmute.
        window.__birthdayMusicPlaying = false;
        setMusicState("blocked");
      }
      if (!el.paused && !el.ended) {
        if (el.currentTime < MUSIC_AUDIBLE_START - 0.02) {
          snapMusicToAudibleStart(el, true);
        }
        markMusicAudible(el);
        return;
      }
      snapMusicToAudibleStart(el, true);
      const p = el.play();
      if (p && typeof p.then === "function") {
        p.then(() => {
          snapMusicToAudibleStart(el, el.currentTime < MUSIC_AUDIBLE_START);
          markMusicAudible(el);
        }).catch(() => {
          window.__birthdayMusicPlaying = false;
          setMusicState("blocked");
        });
      } else {
        markMusicAudible(el);
      }
    }

    /** Guitar starts with heart draw + first pact sentence — not cake bundle load. */
    function cueMusicAtHeart() {
      if (musicCueStarted) return;
      musicCueStarted = true;
      musicWanted = true;
      window.__birthdayMusicCued = true;
      window.__birthdayMusicWanted = true;
      setMusicState("requested");
      unlockAudio();
      tryPlayMusic();
    }

    function resumeMusicIfNeeded() {
      if (!musicWanted || !musicCueStarted) return;
      if (document.hidden) return;
      if (audioCtx && audioCtx.state === "suspended") {
        audioCtx.resume().catch(() => {});
      }
      const cakeCtx = window.__birthdayAudioCtx;
      if (cakeCtx && cakeCtx.state === "suspended") {
        cakeCtx.resume().catch(() => {});
      }
      const el = musicEl || window.__birthdayAudio;
      if (el && el.muted) {
        try {
          el.muted = false;
        } catch (_) {}
      }
      tryPlayMusic();
    }

    function bindMusicRecovery() {
      if (musicListenersBound) return;
      musicListenersBound = true;
      const onGesture = () => {
        unlockAudio();
        resumeMusicIfNeeded();
      };
      // Capture so fireworks clicks unlock even if stopPropagation runs later.
      document.addEventListener("pointerdown", onGesture, true);
      document.addEventListener("touchstart", onGesture, { capture: true, passive: true });
      document.addEventListener("keydown", onGesture);
      document.addEventListener("visibilitychange", resumeMusicIfNeeded);
      window.__introMusicCleanup = () => {
        document.removeEventListener("pointerdown", onGesture, true);
        document.removeEventListener("touchstart", onGesture, true);
        document.removeEventListener("keydown", onGesture);
        document.removeEventListener("visibilitychange", resumeMusicIfNeeded);
        musicListenersBound = false;
      };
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
      if (!ensureAudio()) return;
      if (sfxLoadState === "loading" || sfxLoadState === "ready") return;
      if (whistleBuf && boomBufs.length) {
        sfxLoadState = "ready";
        return;
      }
      sfxLoadState = "loading";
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
          sfxLoadState = whistleBuf || boomBufs.length ? "ready" : "failed";
        })
        .catch(() => {
          sfxLoadState = whistleBuf || boomBufs.length ? "ready" : "failed";
        });
    }

    function unlockAudio() {
      const ac = ensureAudio();
      if (!ac) return;
      if (ac.state === "suspended") ac.resume().catch(() => {});
      audioUnlocked = true;
      preloadSfx();
      preloadMusic();
      resumeMusicIfNeeded();
    }

    function playBuffer(buf, gainValue, rate) {
      if (!buf || !audioCtx || !masterGain) return null;
      // Do not bail on suspended — schedule now; resume() makes it audible (opening salvos).
      const ac = audioCtx;
      const src = ac.createBufferSource();
      src.buffer = buf;
      if (rate) src.playbackRate.value = rate;
      const g = ac.createGain();
      g.gain.value = gainValue;
      src.connect(g);
      g.connect(masterGain);
      activeSfxSources.add(src);
      src.onended = () => {
        activeSfxSources.delete(src);
      };
      try {
        src.start();
      } catch (_) {
        activeSfxSources.delete(src);
        return null;
      }
      return { src, g };
    }

    function silenceAllSfx() {
      for (const r of rockets) {
        if (r && r.voice && typeof r.voice.stop === "function") {
          try {
            r.voice.stop();
          } catch (_) {}
        }
        if (r) r.voice = null;
      }
      for (const src of activeSfxSources) {
        try {
          src.stop();
        } catch (_) {}
      }
      activeSfxSources.clear();
      activeWhistles = 0;
    }

    /** Synth rising bandpass-noise rocket whistle (loading / failed-sample bridge). */
    function startSynthWhistle() {
      if (!audioUnlocked || !ensureAudio()) return null;
      if (activeWhistles >= MAX_WHISTLES) return null;
      if (!sharedNoise) return null;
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
      activeSfxSources.add(src);
      activeSfxSources.add(whoosh);
      activeWhistles += 1;
      window.__sfxMode = "synth";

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
          activeSfxSources.delete(src);
          activeSfxSources.delete(whoosh);
        },
      };
    }

    /** Synth boom fallback (thump + crack). */
    function playSynthBoom(kind) {
      if (!audioUnlocked || !ensureAudio()) return;
      if (!sharedNoise) return;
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
      activeSfxSources.add(crack);
      crack.onended = () => activeSfxSources.delete(crack);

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
      activeSfxSources.add(snap);
      snap.onended = () => activeSfxSources.delete(snap);
      window.__sfxMode = "synth";
    }

    /**
     * Launch whistle: CC0 sample preferred; synth while samples load or if decode failed
     * so opening fireworks are never silent (v10 opening UX).
     */
    function startLaunchWhistle() {
      if (!audioUnlocked || !ensureAudio()) return null;
      if (activeWhistles >= MAX_WHISTLES) return null;
      if (sfxLoadState === "idle" || sfxLoadState === "loading") {
        preloadSfx();
      }
      if (whistleBuf) {
        const ac = audioCtx;
        const rate = between(0.92, 1.08);
        const voice = playBuffer(whistleBuf, between(0.42, 0.58), rate);
        if (!voice) return startSynthWhistle();
        window.__sfxMode = "recorded";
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

    /** Sharp go-off boom: CC0 sample preferred, synth fallback (opening / failed decode). */
    function playExplosionBoom(kind) {
      if (!audioUnlocked || !ensureAudio()) return;
      if (sfxLoadState === "idle" || sfxLoadState === "loading") {
        preloadSfx();
      }
      if (boomBufs.length) {
        const buf = boomBufs[(Math.random() * boomBufs.length) | 0];
        playBuffer(buf, between(0.55, 0.78), between(0.94, 1.06));
        window.__sfxMode = "recorded";
        return;
      }
      playSynthBoom(kind);
    }

    function installFiberCaptureHook() {
      try {
        if (window.__fiberRoots) return;
        window.__fiberRoots = new Set();
        const prev = window.__REACT_DEVTOOLS_GLOBAL_HOOK__;
        window.__REACT_DEVTOOLS_GLOBAL_HOOK__ = window.__REACT_DEVTOOLS_GLOBAL_HOOK__ || {
          supportsFiber: true,
          renderers: new Map(),
          isDisabled: false,
          inject(r) {
            const id = this.renderers.size + 1;
            this.renderers.set(id, r);
            return id;
          },
          onCommitFiberRoot(id, root) {
            window.__fiberRoots.add(root);
            if (prev && typeof prev.onCommitFiberRoot === "function") prev.onCommitFiberRoot(id, root);
          },
          onCommitFiberUnmount() {
            if (prev && typeof prev.onCommitFiberUnmount === "function") prev.onCommitFiberUnmount();
          },
          onPostCommitFiberRoot() {
            if (prev && typeof prev.onPostCommitFiberRoot === "function") prev.onPostCommitFiberRoot();
          },
          checkDCE() {},
        };
        if (prev && prev.renderers) {
          for (const [k, v] of prev.renderers) window.__REACT_DEVTOOLS_GLOBAL_HOOK__.renderers.set(k, v);
        }
      } catch (_) {}
    }

    function getR3FStore() {
      if (r3fStore) return r3fStore;
      const roots = window.__fiberRoots;
      if (!roots || !roots.size) return null;
      for (const root of roots) {
        const seen = new Set();
        const stack = [root.current];
        let hops = 0;
        while (stack.length) {
          const node = stack.pop();
          if (!node || seen.has(node)) continue;
          seen.add(node);
          if (++hops > 60000) break;
          const v = node.memoizedProps && node.memoizedProps.value;
          if (v && typeof v.getState === "function") {
            try {
              if (v.getState().scene) {
                r3fStore = v;
                return r3fStore;
              }
            } catch (_) {}
          }
          if (node.child) stack.push(node.child);
          if (node.sibling) stack.push(node.sibling);
        }
      }
      return null;
    }

    function getR3FState() {
      const store = getR3FStore();
      if (!store) return null;
      try {
        return store.getState();
      } catch (_) {
        return null;
      }
    }

    function getScratchVec3() {
      if (_tmpVec3) return _tmpVec3;
      // window.__THREE__ is only a version string in this build — do not use it as a namespace.
      // Minimal stand-in that satisfies Object3D.getWorldPosition(target)
      _tmpVec3 = {
        x: 0,
        y: 0,
        z: 0,
        set(x, y, z) {
          this.x = x;
          this.y = y;
          this.z = z;
          return this;
        },
        setFromMatrixPosition(m) {
          const e = m.elements;
          this.x = e[12];
          this.y = e[13];
          this.z = e[14];
          return this;
        },
      };
      return _tmpVec3;
    }

    function makeColor(r, g, b) {
      return {
        r,
        g,
        b,
        setRGB(rr, gg, bb) {
          this.r = rr;
          this.g = gg;
          this.b = bb;
          return this;
        },
        toArray(array, offset) {
          const o = offset || 0;
          const arr = array || [];
          arr[o] = this.r;
          arr[o + 1] = this.g;
          arr[o + 2] = this.b;
          return arr;
        },
      };
    }

    function findCandleParts(scene, force) {
      if (!scene) return cakeSceneRefs;
      if (!force && cakeSceneRefs && cakeSceneRefs.flame) return cakeSceneRefs;
      let flame = null;
      let sparkler = null;
      let cloud = null;
      let candleLight = null;
      let candleBody = null;
      let candleGroup = null;
      scene.traverse((obj) => {
        if (!obj) return;
        if (obj.isPointLight && !candleLight && obj.color && obj.distance > 10 && obj.distance < 20) {
          candleLight = obj;
        }
        if (obj.isMesh && obj.geometry && obj.geometry.type === "SphereGeometry") {
          const p = obj.geometry.parameters || {};
          if (Math.abs((p.radius || 0) - 0.09) < 0.02 && obj.material && obj.material.emissiveIntensity > 2) {
            flame = obj;
          }
        }
        if (obj.isMesh && obj.geometry && obj.geometry.type === "CylinderGeometry") {
          const p = obj.geometry.parameters || {};
          if (Math.abs((p.height || 0) - 1.2) < 0.15 && (p.radiusTop || 0) < 0.08) {
            candleBody = obj;
          }
        }
        if (obj.isInstancedMesh) {
          const n = obj.count | 0;
          if (n > 40 && n < 80 && obj.geometry && obj.geometry.type === "SphereGeometry") {
            sparkler = obj;
          } else if (n > 1200) {
            cloud = obj;
          }
        }
      });
      if (flame && flame.parent) candleGroup = flame.parent;
      if (flame || sparkler || cloud) {
        cakeSceneRefs = { flame, sparkler, cloud, candleLight, candleBody, candleGroup };
      }
      return cakeSceneRefs;
    }

    function projectWorldToScreen(wx, wy, wz) {
      const st = getR3FState();
      if (!st || !st.camera) return null;
      const camera = st.camera;
      try {
        camera.updateMatrixWorld(true);
      } catch (_) {}
      const e = camera.matrixWorldInverse && camera.matrixWorldInverse.elements;
      const p = camera.projectionMatrix && camera.projectionMatrix.elements;
      if (!e || !p) return null;
      // View transform
      const vx = e[0] * wx + e[4] * wy + e[8] * wz + e[12];
      const vy = e[1] * wx + e[5] * wy + e[9] * wz + e[13];
      const vz = e[2] * wx + e[6] * wy + e[10] * wz + e[14];
      const vw = e[3] * wx + e[7] * wy + e[11] * wz + e[15];
      // Projection (previous code loaded p but never applied it → tip always rejected)
      const cx = p[0] * vx + p[4] * vy + p[8] * vz + p[12] * vw;
      const cy = p[1] * vx + p[5] * vy + p[9] * vz + p[13] * vw;
      const cz = p[2] * vx + p[6] * vy + p[10] * vz + p[14] * vw;
      const cw = p[3] * vx + p[7] * vy + p[11] * vz + p[15] * vw;
      if (!Number.isFinite(cw) || Math.abs(cw) < 1e-8) return null;
      const ndcX = cx / cw;
      const ndcY = cy / cw;
      const ndcZ = cz / cw;
      if (ndcZ < -1.25 || ndcZ > 1.25) return null;
      return {
        x: (ndcX * 0.5 + 0.5) * W,
        y: (-ndcY * 0.5 + 0.5) * H,
        z: ndcZ,
        wx,
        wy,
        wz,
      };
    }

    function readCandleTipScreen() {
      const st = getR3FState();
      if (!st || !st.scene || !st.camera) return candleTip;
      const parts = findCandleParts(st.scene);
      let wx = 0;
      let wy = 6.62; // v3 flame-top world Y (axis-centered candle)
      let wz = 0;
      let haveMesh = false;
      if (parts && parts.flame) {
        try {
          parts.flame.updateMatrixWorld(true);
          const pos = getScratchVec3();
          parts.flame.getWorldPosition(pos);
          const rad =
            (parts.flame.geometry && parts.flame.geometry.parameters && parts.flame.geometry.parameters.radius) || 0.09;
          wx = pos.x;
          wy = pos.y + rad * 0.85;
          wz = pos.z;
          haveMesh = Number.isFinite(wx) && Number.isFinite(wy) && Number.isFinite(wz);
        } catch (_) {}
      }
      if (!haveMesh && !(parts && parts.flame)) {
        // No candle mesh yet — keep prior tip; never fall back to highest cake particle
        return candleTip;
      }
      const tip = projectWorldToScreen(wx, wy, wz);
      if (tip) {
        tip.wy = wy;
        candleTip = tip;
        return tip;
      }
      return candleTip;
    }

    function rememberMatRest(mat, extra) {
      if (!mat.userData.__introRest) {
        mat.userData.__introRest = {
          emissiveIntensity: mat.emissiveIntensity,
          opacity: mat.opacity,
          visible: true,
        };
        if (extra) Object.assign(mat.userData.__introRest, extra);
      }
      return mat.userData.__introRest;
    }

    function captureParticleLitState(cloud) {
      if (!cloud || !cloud.instanceMatrix) return null;
      try {
        cloud.updateMatrixWorld(true);
      } catch (_) {}
      const count = cloud.count | 0;
      if (count < 10) return null;
      const arr = cloud.instanceMatrix.array;
      const ys = new Float32Array(count);
      let minY = Infinity;
      let maxY = -Infinity;
      let nonzero = 0;
      // Use LOCAL instance Y — cake particles are stacked on local Y (la span).
      // World projection can read all-zeros if captured before the cake RAF writes seats.
      for (let i = 0; i < count; i++) {
        const ly = arr[i * 16 + 13];
        ys[i] = ly;
        if (ly < minY) minY = ly;
        if (ly > maxY) maxY = ly;
        if (Math.abs(ly) > 0.01 || Math.abs(arr[i * 16 + 12]) > 0.01) nonzero += 1;
      }
      if (!(maxY > minY) || nonzero < count * 0.05) {
        // Matrices not populated yet — known v3 cake local Y span ≈ ±la/2
        minY = -CAKE_LA / 2;
        maxY = CAKE_LA / 2;
      }
      let colors = null;
      if (cloud.instanceColor && cloud.instanceColor.array) {
        colors = new Float32Array(cloud.instanceColor.array);
      }
      return { cloud, colors, ys, minY, maxY, count };
    }

    function refreshParticleLitState(force) {
      const st = getR3FState();
      if (!st || !st.scene) return particleLitState;
      const parts = findCandleParts(st.scene, !!force);
      if (!parts || !parts.cloud) return particleLitState;
      const next = captureParticleLitState(parts.cloud);
      if (!next) return particleLitState;
      const spanOk = next.maxY - next.minY > 1;
      if (!particleLitState || force || spanOk) {
        if (particleLitState && particleLitState.colors && !next.colors) next.colors = particleLitState.colors;
        particleLitState = next;
      }
      if (parts.cloud.material) installIntroHeightClip(parts.cloud.material);
      return particleLitState;
    }

    /**
     * Cake useFrame rewrites instance matrices every frame, so scale hacks don't stick.
     * Install a per-particle world-Y discard uniform into the diamond glitter material.
     */
    function installIntroHeightClip(mat) {
      if (!mat || mat.userData.__introClipInstalled) return;
      mat.userData.__introClipInstalled = true;
      const prevCompile = mat.onBeforeCompile;
      const prevKey = mat.customProgramCacheKey ? mat.customProgramCacheKey.bind(mat) : null;
      mat.onBeforeCompile = (shader) => {
        if (typeof prevCompile === "function") prevCompile(shader);
        shader.uniforms.uIntroCutY = { value: 1e6 };
        mat.userData.uIntroCutY = shader.uniforms.uIntroCutY;
        shader.vertexShader = shader.vertexShader.replace(
          "void main() {",
          "varying float vIntroWorldY;\nvoid main() {"
        );
        shader.vertexShader = shader.vertexShader.replace(
          "#include <project_vertex>",
          `vec4 introWp = vec4( transformed, 1.0 );
#ifdef USE_INSTANCING
  introWp = instanceMatrix * introWp;
#endif
  introWp = modelMatrix * introWp;
  vIntroWorldY = introWp.y;
#include <project_vertex>`
        );
        shader.fragmentShader = shader.fragmentShader.replace(
          "void main() {",
          "varying float vIntroWorldY;\nuniform float uIntroCutY;\nvoid main() {"
        );
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <clipping_planes_fragment>",
          `#include <clipping_planes_fragment>
  if (vIntroWorldY < uIntroCutY) discard;`
        );
        mat.userData.shader = shader;
      };
      mat.customProgramCacheKey = () =>
        (prevKey ? prevKey() : "diamond") + "|intro-cut-y-v1";
      mat.needsUpdate = true;
    }

    function setIntroCutY(mat, y) {
      if (!mat) return;
      if (mat.userData.uIntroCutY) {
        mat.userData.uIntroCutY.value = y;
        return;
      }
      if (mat.userData.shader && mat.userData.shader.uniforms && mat.userData.shader.uniforms.uIntroCutY) {
        mat.userData.shader.uniforms.uIntroCutY.value = y;
        mat.userData.uIntroCutY = mat.userData.shader.uniforms.uIntroCutY;
      }
    }

    function blackoutCakeParticles(state) {
      if (!state || !state.cloud) return;
      const cloud = state.cloud;
      // Fully hide until height reveal begins (matrices are overwritten by cake RAF)
      cloud.visible = false;
      if (cloud.material) {
        const mat = cloud.material;
        rememberMatRest(mat);
        installIntroHeightClip(mat);
        setIntroCutY(mat, 1e6);
        mat.emissiveIntensity = 0.02;
        mat.opacity = 0.02;
        if (mat.userData.shader && mat.userData.shader.uniforms && mat.userData.shader.uniforms.uSparkle) {
          mat.userData.shader.uniforms.uSparkle.value = 0.02;
        }
      }
    }

    function illuminateParticlesByHeight(spread) {
      // Recapture heights once cake RAF has written real instance seats
      refreshParticleLitState(false);
      if (!particleLitState || !particleLitState.cloud) return;
      let { cloud, minY, maxY } = particleLitState;
      if (!(maxY - minY > 1)) {
        refreshParticleLitState(true);
        if (!particleLitState) return;
        minY = particleLitState.minY;
        maxY = particleLitState.maxY;
        cloud = particleLitState.cloud;
      }
      const mat = cloud.material;
      if (!mat) return;
      installIntroHeightClip(mat);
      const span = Math.max(0.001, maxY - minY);
      // spread 0 → cutoff above cake (all discarded); 1 → below cake (all visible)
      const cutoff = maxY + span * 0.04 - span * 1.08 * spread;
      if (spread <= 0.001) {
        cloud.visible = false;
        setIntroCutY(mat, maxY + span + 1);
        return;
      }
      cloud.visible = true;
      setIntroCutY(mat, cutoff);
      const rest = rememberMatRest(mat) || { emissiveIntensity: 1.55, opacity: 0.96 };
      mat.emissiveIntensity = rest.emissiveIntensity;
      mat.opacity = rest.opacity;
      if (mat.userData.shader && mat.userData.shader.uniforms && mat.userData.shader.uniforms.uSparkle) {
        mat.userData.shader.uniforms.uSparkle.value = lerp(0.5, 2.85, Math.min(1, spread * 1.05));
      }
    }

    function hidePartyDecorations(scene) {
      if (!scene) return;
      for (const obj of decorHidden) {
        if (obj) obj.visible = false;
      }
      const parts = findCandleParts(scene);
      scene.traverse((obj) => {
        if (!obj || obj === scene) return;
        if (obj.isCamera || obj.isLight) return;
        if (parts) {
          if (obj === parts.cloud || obj === parts.flame || obj === parts.sparkler) return;
          if (obj === parts.candleBody || obj === parts.candleLight || obj === parts.candleGroup) return;
          if (parts.candleGroup && (obj === parts.candleGroup || isDescendantOf(obj, parts.candleGroup))) return;
        }
        // Hide EVERY visible mesh/points/instanced mesh that isn't cake cloud or candle
        // (plate rings, balloons, ribbons, confetti, frames, backdrop stars)
        const isDrawable =
          obj.isMesh || obj.isPoints || obj.isInstancedMesh || obj.isLine || obj.isLineSegments;
        if (!isDrawable) return;
        if (parts && obj === parts.cloud) return;
        if (obj.visible !== false) {
          if (!decorHidden.includes(obj)) decorHidden.push(obj);
          obj.visible = false;
          obj.userData.__introWasVisible = true;
        }
      });
    }

    function isDescendantOf(obj, ancestor) {
      let p = obj.parent;
      while (p) {
        if (p === ancestor) return true;
        p = p.parent;
      }
      return false;
    }

    function restorePartyDecorations() {
      for (const obj of decorHidden) {
        if (obj && obj.userData && obj.userData.__introWasVisible) obj.visible = true;
      }
      decorHidden = [];
    }

    /** Keep cake + party props invisible while intro plays; load continues underneath. */
    function applyCakeIntroDim(on) {
      const st = getR3FState();
      if (!st || !st.scene) return false;
      const parts = findCandleParts(st.scene, true);
      if (!parts || !parts.cloud) return false;
      document.documentElement.classList.add("intro-cake-dimming");
      document.documentElement.classList.remove("intro-cake-igniting");
      try {
        if (on) {
          refreshParticleLitState(true);
          if (parts.cloud && parts.cloud.material) installIntroHeightClip(parts.cloud.material);
          if (particleLitState) blackoutCakeParticles(particleLitState);
          else blackoutCakeParticles({ cloud: parts.cloud, count: parts.cloud.count | 0 });
          hidePartyDecorations(st.scene);
          // Candle stays dark until the lead star arrives
          for (const key of ["flame", "sparkler", "candleBody"]) {
            const obj = parts[key];
            if (!obj || !obj.material) continue;
            const mat = obj.material;
            rememberMatRest(mat);
            mat.emissiveIntensity = 0.01;
            mat.opacity = 0.02;
            obj.visible = false;
          }
          if (parts.candleLight) {
            if (parts.candleLight.userData.__introIntensity == null) {
              parts.candleLight.userData.__introIntensity = parts.candleLight.intensity;
            }
            // Intensity is rewritten every R3F frame — hide the light instead
            parts.candleLight.visible = false;
            parts.candleLight.intensity = 0;
          }
          // cloud.visible handled by blackoutCakeParticles (false until height reveal)
          cakeHidden = true;
          candleDimmed = true;
          return true;
        }
      } catch (_) {}
      candleDimmed = !!on;
      return cakeHidden;
    }

    /** Retry hide until R3F store + candle cloud exist (first canvas frames often miss the store). */
    function ensureCakeHidden() {
      if (phase === "ignite" || phase === "leaving" || finished) return;
      if (cakeHidden && particleLitState && decorHidden.length) {
        // Re-assert blackout in case expand/idle rewrote instance colors
        blackoutCakeParticles(particleLitState);
        for (const obj of decorHidden) if (obj) obj.visible = false;
        return;
      }
      applyCakeIntroDim(true);
    }

    function igniteCakeFromCandle(t) {
      const st = getR3FState();
      if (!st || !st.scene) return;
      const parts = findCandleParts(st.scene);
      if (!parts) return;
      document.documentElement.classList.add("intro-cake-igniting");
      document.documentElement.classList.remove("intro-cake-dimming");
      const hold = CANDLE_HOLD_MS / IGNITE_MS;
      const spread = t <= hold ? 0 : Math.min(1, (t - hold) / (1 - hold));
      try {
        // Candle sparkle merges first — fully lit during the solo hold
        if (parts.flame) {
          parts.flame.visible = true;
          if (parts.flame.material) {
            const mat = parts.flame.material;
            const rest = rememberMatRest(mat) || { emissiveIntensity: 2.8, opacity: 0.92 };
            const lit = Math.min(1, Math.max(0, t / 0.1));
            mat.emissiveIntensity = lerp(0.02, rest.emissiveIntensity, lit);
            mat.opacity = lerp(0.08, rest.opacity, lit);
          }
        }
        if (parts.sparkler) {
          parts.sparkler.visible = true;
          if (parts.sparkler.material) {
            const mat = parts.sparkler.material;
            const rest = rememberMatRest(mat) || { emissiveIntensity: 3.1, opacity: 0.88 };
            const s = easeOutCubic(Math.min(1, Math.max(0, (t - 0.04) / 0.2)));
            mat.emissiveIntensity = lerp(0.05, rest.emissiveIntensity, s);
            mat.opacity = lerp(0.06, rest.opacity, s);
          }
        }
        if (parts.candleBody) {
          parts.candleBody.visible = t > 0.02;
          if (parts.candleBody.material) {
            const mat = parts.candleBody.material;
            const rest = rememberMatRest(mat) || { emissiveIntensity: 0.35, opacity: 1 };
            mat.emissiveIntensity = lerp(0.02, rest.emissiveIntensity, Math.min(1, t / 0.15));
            mat.opacity = rest.opacity != null ? rest.opacity : 1;
          }
        }
        if (parts.candleLight) {
          parts.candleLight.visible = true;
          if (parts.candleLight.userData.__introIntensity != null) {
            parts.candleLight.intensity = lerp(0, parts.candleLight.userData.__introIntensity, Math.min(1, t / 0.15));
          }
        }
        // Particle-level top→bottom illumination by world height (not canvas mask)
        if (spread <= 0) {
          if (particleLitState) blackoutCakeParticles(particleLitState);
        } else {
          illuminateParticlesByHeight(spread);
        }
      } catch (_) {}
    }

    function resetCakeMaterials() {
      const st = getR3FState();
      if (!st || !st.scene) return;
      const parts = findCandleParts(st.scene);
      if (particleLitState && particleLitState.cloud) {
        const { cloud, colors, count } = particleLitState;
        cloud.visible = true;
        if (colors && cloud.instanceColor && cloud.instanceColor.array) {
          cloud.instanceColor.array.set(colors.subarray(0, count * 3));
          cloud.instanceColor.needsUpdate = true;
        }
        if (cloud.material) {
          setIntroCutY(cloud.material, -1e6); // show all particles
        }
      }
      if (parts) {
        for (const key of ["cloud", "flame", "sparkler", "candleBody"]) {
          const obj = parts[key];
          if (!obj) continue;
          obj.visible = true;
          if (!obj.material || !obj.material.userData.__introRest) continue;
          const mat = obj.material;
          const rest = mat.userData.__introRest;
          mat.emissiveIntensity = rest.emissiveIntensity;
          mat.opacity = rest.opacity;
          if (key === "cloud") {
            setIntroCutY(mat, -1e6);
            if (mat.userData.shader && mat.userData.shader.uniforms && mat.userData.shader.uniforms.uSparkle) {
              mat.userData.shader.uniforms.uSparkle.value = 2.85;
            }
          }
        }
        if (parts.candleLight) {
          parts.candleLight.visible = true;
          if (parts.candleLight.userData.__introIntensity != null) {
            parts.candleLight.intensity = parts.candleLight.userData.__introIntensity;
          }
        }
      }
      restorePartyDecorations();
      document.documentElement.classList.remove("intro-cake-dimming", "intro-cake-igniting");
      document.documentElement.style.removeProperty("--intro-cake-bright");
      document.documentElement.style.removeProperty("--intro-lit-frac");
      document.documentElement.style.removeProperty("--intro-lit-pct");
      cakeHidden = false;
      particleLitState = null;
    }

    function catmullRom(p0, p1, p2, p3, t) {
      const t2 = t * t;
      const t3 = t2 * t;
      return {
        x:
          0.5 *
          (2 * p1.x +
            (-p0.x + p2.x) * t +
            (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
            (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
        y:
          0.5 *
          (2 * p1.y +
            (-p0.y + p2.y) * t +
            (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
            (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
      };
    }

    function sampleMotionPath(u) {
      const pts = motionPath;
      if (!pts || pts.length < 2) return { x: W * 0.5, y: H * 0.45 };
      const uu = Math.min(0.9999, Math.max(0, u));
      const segN = pts.length - 1;
      const f = uu * segN;
      const i = Math.min(segN - 1, Math.floor(f));
      const t = f - i;
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[i];
      const p2 = pts[Math.min(segN, i + 1)];
      const p3 = pts[Math.min(segN, i + 2)];
      return catmullRom(p0, p1, p2, p3, t);
    }

    function bakePathArcLength() {
      const steps = 220;
      pathTable = [];
      let arc = 0;
      let prev = sampleMotionPath(0);
      pathTable.push({ u: 0, arc: 0, x: prev.x, y: prev.y });
      for (let i = 1; i <= steps; i++) {
        const u = i / steps;
        const p = sampleMotionPath(u);
        arc += Math.hypot(p.x - prev.x, p.y - prev.y);
        pathTable.push({ u, arc, x: p.x, y: p.y });
        prev = p;
      }
      pathTotalArc = Math.max(1, arc);
    }

    function samplePathByArc(targetArc) {
      const a = Math.min(pathTotalArc, Math.max(0, targetArc));
      const tbl = pathTable;
      if (!tbl || tbl.length < 2) return { x: W * 0.5, y: H * 0.45, u: 0 };
      let lo = 0;
      let hi = tbl.length - 1;
      while (lo < hi - 1) {
        const mid = (lo + hi) >> 1;
        if (tbl[mid].arc < a) lo = mid;
        else hi = mid;
      }
      const p0 = tbl[lo];
      const p1 = tbl[hi];
      const span = p1.arc - p0.arc || 1;
      const t = (a - p0.arc) / span;
      return {
        u: lerp(p0.u, p1.u, t),
        x: lerp(p0.x, p1.x, t),
        y: lerp(p0.y, p1.y, t),
      };
    }

    /** Classic parametric heart (math y-up → screen y-down). t ∈ [0, 2π], cleft at top. */
    function heartPoint(t, cx, cy, sx, sy) {
      const x = 16 * Math.pow(Math.sin(t), 3);
      const yMath =
        13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      return { x: cx + x * sx, y: cy - yMath * sy };
    }

    function computeHeartGeom() {
      const m = Math.min(W, H);
      const narrow = W < 520;
      // Prefer anchoring the top cleft on the projected candle tip when known,
      // so the parked lead already sits near the candle. Fallback: screen center.
      // At t=0: x=0, yMath=13-5-2-1=5 → cleft at (cx, cy - 5*sy).
      const tip = readCandleTipScreen();
      const yMath0 = 5;
      let cx = W * 0.5;
      let cy = H * 0.52;
      // Large enough that desktop ~25/29px italic fits inside with clearance;
      // mobile auto-fits down. Cap so lobes stay on-screen.
      let sx = m * (narrow ? 0.03 : 0.031);
      let sy = m * (narrow ? 0.0245 : 0.025);
      const maxHeartW = W * (narrow ? 0.98 : 0.94);
      if (32 * sx > maxHeartW) {
        const k = maxHeartW / (32 * sx);
        sx *= k;
        sy *= k;
      }
      if (tip && Number.isFinite(tip.x) && Number.isFinite(tip.y)) {
        cx = tip.x;
        cy = tip.y + yMath0 * sy;
        // Keep lobes on-screen after tip anchoring.
        const maxHalfH = Math.min(cy - 8, H - cy - 8);
        const heartHalfH = 17 * sy; // approx max |yMath|
        if (heartHalfH > maxHalfH && maxHalfH > 20) {
          const k = maxHalfH / heartHalfH;
          sx *= k;
          sy *= k;
          cy = tip.y + yMath0 * sy;
        }
      }
      const heartW = 32 * sx;
      const innerW = Math.min(W * 0.92, heartW * (narrow ? 0.88 : 0.78));
      heartGeom = { cx, cy, sx, sy, innerW, heartW };
      return heartGeom;
    }

    /** One continuous elegant heart surrounding centered text (words phase). */
    function rebuildHeartPath(fromX, fromY) {
      pathMode = "heart";
      const g = computeHeartGeom();
      const N = 72;
      const pts = [];
      // Start/end at the top cleft (t=0) where the two upper curves meet; one full rotation.
      for (let i = 0; i <= N; i++) {
        const t = (i / N) * Math.PI * 2;
        pts.push(heartPoint(t, g.cx, g.cy, g.sx, g.sy));
      }
      motionPath = pts;
      const prevFrac = pathTotalArc > 1 ? leadArc / pathTotalArc : 0;
      bakePathArcLength();
      leadArc = prevFrac * pathTotalArc;
      // Soft-place lead onto the path so the star doesn't leave a trail spur.
      if (leadStar && pathTotalArc > 1) {
        const p = samplePathByArc(leadArc);
        leadStar.x = p.x;
        leadStar.y = p.y;
      }
    }

    /** Wide flowing curves only — no loops / abrupt switchbacks. Built once per journey. */
    function rebuildMotionPath(fromX, fromY) {
      pathMode = "journey";
      const m = Math.min(W, H);
      const narrow = W < 520;
      const cx = W * 0.5;
      const sx = fromX != null ? fromX : leadStar ? leadStar.x : cx;
      const sy = fromY != null ? fromY : leadStar ? leadStar.y : H * 0.38;
      const tip = readCandleTipScreen();
      const endX = tip ? tip.x : cx;
      const endY = tip ? tip.y : H * 0.28;
      const wing = m * (narrow ? 0.28 : 0.34);
      motionPath = [
        { x: sx, y: sy },
        { x: lerp(sx, cx + wing, 0.35), y: lerp(sy, H * 0.42, 0.4) },
        { x: cx + wing, y: H * 0.48 },
        { x: cx + wing * 0.55, y: H * 0.58 },
        { x: cx - wing * 0.15, y: H * 0.55 },
        { x: cx - wing * 0.55, y: H * 0.45 },
        { x: cx - wing * 0.25, y: H * 0.36 },
        { x: cx + wing * 0.08, y: H * 0.32 },
        { x: lerp(cx, endX, 0.55), y: lerp(H * 0.3, endY, 0.45) },
        { x: endX, y: endY },
      ];
      const prevFrac = pathTotalArc > 1 ? leadArc / pathTotalArc : 0;
      bakePathArcLength();
      leadArc = prevFrac * pathTotalArc;
    }

    /** Nudge only the final approach tip — never rebuild the whole route mid-flight. */
    function ensurePathEndsAtCandle() {
      // Parked post-heart flow has no journey path; contraction translates the galaxy.
      if (pathMode === "parked") return;
      const tip = readCandleTipScreen();
      if (!tip || motionPath.length < 3) return;
      const end = motionPath[motionPath.length - 1];
      if (Math.hypot(end.x - tip.x, end.y - tip.y) < 1.2) return;
      const frac = pathTotalArc > 1 ? leadArc / pathTotalArc : 0;
      motionPath[motionPath.length - 1] = { x: tip.x, y: tip.y };
      const pre = motionPath[motionPath.length - 2];
      motionPath[motionPath.length - 2] = {
        x: lerp(pre.x, tip.x, 0.4),
        y: lerp(pre.y, tip.y, 0.4),
      };
      bakePathArcLength();
      leadArc = frac * pathTotalArc;
    }

    function leadSpeedScale(u) {
      if (u > 1 - LEAD_APPROACH_ARC) {
        const t = (u - (1 - LEAD_APPROACH_ARC)) / LEAD_APPROACH_ARC;
        return lerp(1, 0.22, easeOutCubic(t));
      }
      return 1;
    }

    /** Sync to sentence state machine — outline closes when the final hold ends. */
    function heartProgressAt(now) {
      let elapsed = 0;
      for (let i = 0; i < wordIndex; i++) {
        const hold = i === LINES.length - 1 ? LINE_HOLD_FINAL_MS : LINE_HOLD_MS;
        elapsed += LINE_MOVE_MS + hold + LINE_FADE_MS;
      }
      const hold = lineHoldMs();
      const local = Math.max(0, now - phaseStart);
      if (wordSub === "in") elapsed += Math.min(LINE_MOVE_MS, local);
      else if (wordSub === "hold") elapsed += LINE_MOVE_MS + Math.min(hold, local);
      else elapsed += LINE_MOVE_MS + hold + Math.min(LINE_FADE_MS, local);
      return Math.min(1, elapsed / HEART_COMPLETE_MS);
    }

    function updateHeartFade(now) {
      if (!heartFadeStart) return;
      const uWall = Math.min(1, Math.max(0, (now - heartFadeStart) / HEART_FADE_MS));
      // Cap per-frame progress so a stalled RAF cannot skip the whole dissolve.
      heartFadeU = Math.min(1, Math.max(heartFadeU, Math.min(uWall, heartFadeU + 0.14)));
      heartFadeMul = 1 - heartFadeU;
      // Optional dissolve capture when URL has captureFade=1 (verification only).
      if (
        /(?:\?|&)captureFade=1(?:&|$)/.test(location.search || "") &&
        !window.__heartFadeShot &&
        heartFadeMul < 0.98 &&
        heartFadeMul >= 0.12 &&
        heartTrail.length > 20
      ) {
        try {
          window.__heartFadeShot = {
            fade: heartFadeMul,
            trail: heartTrail.length,
            dataUrl: canvas.toDataURL("image/png"),
          };
        } catch (_) {}
      }
      if (heartFadeU >= 1) {
        heartTrail = [];
        heartFadeStart = 0;
        heartFadeMul = 0;
        heartFadeU = 0;
      }
    }

    /** Keep the lead parked at the galaxy center (brightest, gently sparkling). */
    function parkLeadAtGalaxyCenter(dt) {
      if (!leadStar) return;
      leadStar.x = galaxyCx;
      leadStar.y = galaxyCy;
      leadStar.r = 0;
      leadStar.a = 0;
      leadStar.alpha = 1;
      leadStar.brightness = Math.max(96, leadStar.brightness || 96);
      leadStar.tw += (dt != null ? dt : 0.016) * 2.4 * (leadStar.twSpeed || 1);
      pushTrail(leadStar.x, leadStar.y, true);
      for (let i = 0; i < trail.length; i++) trail[i].a *= 1 - (dt != null ? dt : 0.016) * 0.5;
    }

    /** Heart closes at top cleft → galaxy begins; lead stays put as the center. */
    function beginHeartToGalaxy(now) {
      hideLine();
      heartFadeStart = now != null ? now : performance.now();
      heartFadeMul = 1;
      heartFadeU = 0;
      pathMode = "parked";
      motionPath = [];
      pathTable = [];
      pathTotalArc = 1;
      leadArc = 0;
      // Keep completed heart visible while it dissolves into the spiral.
      // No rebuildMotionPath journey — lead remains at the heart close point.
      seedGalaxyFromTrail({ keepHeart: true, centerOnLead: true });
      parkLeadAtGalaxyCenter(0);
      setPhase("galaxy");
    }

    function updateLeadAlongPath(dt, now) {
      if (!leadStar) return;
      if (pathMode === "parked") {
        parkLeadAtGalaxyCenter(dt);
        return leadStar;
      }
      if (pathMode === "heart") {
        // Time-paced heart reveal — lead keeps moving through the whole final sentence.
        const prog = heartProgressAt(now != null ? now : performance.now());
        leadArc = prog * pathTotalArc;
        const p = samplePathByArc(leadArc);
        const tangent = samplePathByArc(Math.min(pathTotalArc, leadArc + 4));
        leadStar.spin = Math.atan2(tangent.y - p.y, tangent.x - p.x);
        leadStar.x = p.x;
        leadStar.y = p.y;
        for (let i = 0; i < trail.length; i++) trail[i].a *= 1 - dt * 0.22;
        pushTrail(p.x, p.y, false);
        pushHeartTrail(p.x, p.y, prog);
        maybeSyncShineWithStar(p.x, p.y);
        return p;
      }
      // Legacy journey path (unused after heart→parked flow)
      ensurePathEndsAtCandle();
      const pos = samplePathByArc(leadArc);
      const spd = LEAD_SPEED * leadSpeedScale(pos.u);
      leadArc = Math.min(pathTotalArc, leadArc + spd * dt);
      const p = samplePathByArc(leadArc);
      const tangent = samplePathByArc(Math.min(pathTotalArc, leadArc + 3));
      const ang = Math.atan2(tangent.y - p.y, tangent.x - p.x);
      leadStar.spin = ang;
      leadStar.x = p.x;
      leadStar.y = p.y;
      for (let i = 0; i < trail.length; i++) {
        trail[i].a *= 1 - dt * 0.4;
      }
      pushTrail(p.x, p.y, false);
      return p;
    }

    function resize() {
      W = root.clientWidth || window.innerWidth;
      H = root.clientHeight || window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (pathMode === "heart" || phase === "words") {
        if (leadStar || motionPath.length) {
          rebuildHeartPath(leadStar ? leadStar.x : null, leadStar ? leadStar.y : null);
        }
      } else if (pathMode === "parked" && leadStar) {
        // Keep galaxy centered on the parked lead through resize.
        galaxyCx = leadStar.x;
        galaxyCy = leadStar.y;
      }
      if (phase === "words" && wordSub !== "out") fitAndShowLine(wordIndex, false);
      else if (heartGeom) placePactTextInHeart();
    }


    function loadCakeBundle() {
      if (cakeScriptsInjected) return;
      cakeScriptsInjected = true;
      window.__BIRTHDAY_INTRO_DONE = true;
      const inject = (src) => {
        const s = document.createElement("script");
        s.type = "module";
        if (src.includes("index-CZPyPNxJ")) s.crossOrigin = "anonymous";
        s.src = src;
        document.body.appendChild(s);
        return s;
      };
      // wish-frames must evaluate before the cake bundle reads __birthdayWishFrames.
      const wishSrc = CAKE_SCRIPTS[0];
      const rest = CAKE_SCRIPTS.slice(1);
      let restStarted = false;
      const startRest = () => {
        if (restStarted) return;
        restStarted = true;
        if (wishPoll) {
          clearInterval(wishPoll);
          wishPoll = null;
        }
        for (const src of rest) inject(src);
        preloadGestureEngine();
      };
      let wishPoll = null;
      const wish = inject(wishSrc);
      wish.addEventListener("load", startRest);
      wish.addEventListener("error", startRest);
      // Prefer frames being ready over a blind timeout; 4s remains last-resort.
      wishPoll = window.setInterval(() => {
        if (window.__birthdayWishFrames && window.__birthdayWishFrames.length >= 8) {
          startRest();
        }
      }, 40);
      window.setTimeout(startRest, 4000);
    }

    /** Network-prefetch cake + gesture assets during fireworks (no execute / no camera). */
    function prefetchSecondaryAssets() {
      if (secondaryPrefetchStarted) return;
      secondaryPrefetchStarted = true;
      const urls = [
        CAKE_SCRIPTS[0],
        CAKE_SCRIPTS[1],
        CAKE_SCRIPTS[2],
        "./wish-layer.css?v=120",
        ...MEDIAPIPE_SCRIPTS,
        ...MEDIAPIPE_ASSETS,
      ];
      for (const href of urls) {
        try {
          const link = document.createElement("link");
          link.rel = "prefetch";
          if (href.endsWith(".js")) link.as = "script";
          else if (href.endsWith(".wasm")) link.as = "fetch";
          else link.as = "fetch";
          link.href = href;
          link.crossOrigin = "anonymous";
          document.head.appendChild(link);
        } catch (_) {}
      }
    }

    function loadScriptOnce(src) {
      return new Promise((resolve, reject) => {
        const ex = document.querySelector(`script[src="${src}"]`);
        if (ex) {
          if (ex.dataset.bcLoaded === "1") {
            resolve();
            return;
          }
          if (ex.dataset.bcLoaded === "error") {
            reject(new Error("Failed to load " + src));
            return;
          }
          const ok = () => resolve();
          const bad = () => reject(new Error("Failed to load " + src));
          ex.addEventListener("load", ok, { once: true });
          ex.addEventListener("error", bad, { once: true });
          return;
        }
        const s = document.createElement("script");
        s.src = src;
        s.async = true;
        s.dataset.bcLoaded = "0";
        s.onload = () => {
          s.dataset.bcLoaded = "1";
          resolve();
        };
        s.onerror = () => {
          s.dataset.bcLoaded = "error";
          reject(new Error("Failed to load " + src));
        };
        document.body.appendChild(s);
      });
    }

    /**
     * One MediaPipe owner: shared promise used by intro prefetch + cake activate.
     * Never opens the camera; only loads control/drawing/hands scripts once.
     */
    function ensureGesturePreloadPromise() {
      if (window.__birthdayGesturePreloadPromise) return window.__birthdayGesturePreloadPromise;
      gesturePreloadStarted = true;
      window.__birthdayGesturePreloadStarted = true;
      window.__birthdayGesturePreloadPromise = Promise.all(
        MEDIAPIPE_SCRIPTS.map((src) => loadScriptOnce(src).catch(() => null))
      ).then(() => !!window.Hands);
      return window.__birthdayGesturePreloadPromise;
    }

    /** Decode MediaPipe scripts early so camera activate is warm; never opens camera. */
    function preloadGestureEngine() {
      if (gesturePreloadStarted && window.__birthdayGesturePreloadPromise) {
        // Still prefer cake's loader once the module exports it (same shared promise).
        if (typeof window.__birthdayPreloadGestures === "function") {
          window.__birthdayPreloadGestures().catch(() => {});
        }
        return;
      }
      const run = () => {
        if (typeof window.__birthdayPreloadGestures === "function") {
          window.__birthdayPreloadGestures().catch(() => {});
          return;
        }
        ensureGesturePreloadPromise();
      };
      if (cakeScriptsInjected) run();
      else window.setTimeout(run, 0);
    }

    /** Prep real cake behind the gate early; keep HUD hidden until handoff. */
    function prepCakeEarly() {
      if (cakePrepScheduled || cakeScriptsInjected || finished) return;
      cakePrepScheduled = true;
      document.documentElement.classList.add("intro-cake-warming");
      document.documentElement.classList.remove("intro-cake-ready");
      // Defer heavy module parse/WebGL so the intro RAF can keep painting words/galaxy.
      window.setTimeout(() => {
        if (finished || cakeScriptsInjected) return;
        loadCakeBundle();
        watchCakeReady();
      }, 120);
    }

    /**
     * After geometry/candle coords exist, switch R3F to demand-frame mode.
     * NOTE: frameloop "never" ignores invalidate() — must use "demand" + invalidate.
     */
    function suspendCakeLoopIfWarm() {
      if (cakeLoopSuspended || cakeLoopRestored || finished) return false;
      if (phase === "ignite" || phase === "leaving") return false;
      const st = getR3FState();
      if (!st || typeof st.setFrameloop !== "function") return false;
      if (!cakeReady) return false;
      // Never invent a fallback tip — wait for a live projection so lead→candle stays true.
      if (!candleTip || candleTip.fallback) {
        demandCakeFrame();
        readCandleTipScreen();
        if (!candleTip || candleTip.fallback) return false;
      }
      try {
        st.setFrameloop("demand");
        cakeLoopSuspended = true;
        window.__cakeFrameloop = "demand";
        if (typeof st.invalidate === "function") st.invalidate();
        return true;
      } catch (_) {
        return false;
      }
    }

    /** Demand a single R3F frame while on demand-loop (tip / seat refresh). */
    function demandCakeFrame() {
      const st = getR3FState();
      if (!st) return;
      try {
        if (cakeLoopSuspended && st.frameloop !== "demand" && typeof st.setFrameloop === "function") {
          st.setFrameloop("demand");
          window.__cakeFrameloop = "demand";
        }
        if (typeof st.invalidate === "function") st.invalidate();
      } catch (_) {}
    }

    /** Restore continuous cake RAF before ignition / reveal. */
    function restoreCakeLoop(reason) {
      if (cakeLoopRestored) return;
      const st = getR3FState();
      cakeLoopRestored = true;
      cakeLoopSuspended = false;
      try {
        window.__cakeFrameloop = "always";
        window.__cakeFrameloopRestore = reason || "ignite";
        if (st && typeof st.setFrameloop === "function") st.setFrameloop("always");
        if (st && typeof st.invalidate === "function") st.invalidate();
      } catch (_) {}
    }

    function markCakeReady(source) {
      if (cakeReady) return;
      cakeReady = true;
      try {
        window.__cakeReadySource = source || "unknown";
      } catch (_) {}
      applyCakeIntroDim(true);
      readCandleTipScreen();
      refreshParticleLitState(true);
      ensurePathEndsAtCandle();
      window.setTimeout(() => {
        if (!finished && phase !== "ignite" && phase !== "leaving") {
          readCandleTipScreen();
          refreshParticleLitState(true);
          warmLiveTargetsAsync();
          suspendCakeLoopIfWarm();
        }
      }, 120);
      window.setTimeout(() => {
        if (!finished && phase !== "ignite" && phase !== "leaving") {
          suspendCakeLoopIfWarm();
        }
      }, 400);
    }

    function watchCakeReady() {
      const start = performance.now();
      const poll = () => {
        if (finished) return;
        const c = document.querySelector("#root canvas");
        const hasCanvas = !!(c && c.width > 8 && c.height > 8);
        if (hasCanvas) {
          cakeReadyFrames += 1;
          const st = getR3FState();
          const hasScene = !!(st && st.scene);
          const hasWishes =
            Array.isArray(window.__birthdayWishFrames) &&
            window.__birthdayWishFrames.length >= 8;
          // Require a live R3F scene (or long warm) so size-alone / timeout don't lock wrong frames.
          if (cakeReadyFrames >= 3 && hasWishes && (hasScene || cakeReadyFrames >= 90)) {
            markCakeReady(hasScene ? "scene" : "warm-frames");
            return;
          }
        }
        const waited = performance.now() - start;
        // Former bug: 45s set cakeReady=true with zero evidence. Refuse that.
        if (waited > 45000) {
          const st = getR3FState();
          const hasScene = !!(st && st.scene);
          const hasWishes =
            Array.isArray(window.__birthdayWishFrames) &&
            window.__birthdayWishFrames.length >= 8;
          if (hasCanvas && hasWishes && (hasScene || cakeReadyFrames >= 3)) {
            markCakeReady(hasScene ? "timeout-scene" : "timeout-partial");
            return;
          }
          if (waited > 120000 && hasCanvas) {
            // Absolute ceiling only when a real cake canvas exists.
            markCakeReady("timeout-canvas-only");
            return;
          }
          if (waited > 120000 && !hasCanvas) {
            try {
              window.__cakeReadySource = "timeout-empty-refused";
            } catch (_) {}
            return;
          }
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

    function easeInCubic(t) {
      return t * t * t;
    }

    function lerp(a, b, t) {
      return a + (b - a) * t;
    }

    function mulMat4Point(m, x, y, z) {
      const rw = m[3] * x + m[7] * y + m[11] * z + m[15];
      const inv = rw !== 0 ? 1 / rw : 1;
      return {
        x: (m[0] * x + m[4] * y + m[8] * z + m[12]) * inv,
        y: (m[1] * x + m[5] * y + m[9] * z + m[13]) * inv,
        z: (m[2] * x + m[6] * y + m[10] * z + m[14]) * inv,
      };
    }

    function mulMat4Mat4(a, b) {
      const o = new Float32Array(16);
      for (let c = 0; c < 4; c++) {
        for (let r = 0; r < 4; r++) {
          o[c * 4 + r] =
            a[0 * 4 + r] * b[c * 4 + 0] +
            a[1 * 4 + r] * b[c * 4 + 1] +
            a[2 * 4 + r] * b[c * 4 + 2] +
            a[3 * 4 + r] * b[c * 4 + 3];
        }
      }
      return o;
    }

    /** Read ACTUAL particle screen seats from the live v3 InstancedMesh. */
    function readLiveCakeScreenTargets() {
      let state = getR3FState();
      if (!state) {
        const cakeCanvas = document.querySelector("#root canvas");
        if (!cakeCanvas) return null;
        const fiber = cakeCanvas.__r3f;
        if (!fiber || !fiber.root || typeof fiber.root.getState !== "function") return null;
        try {
          state = fiber.root.getState();
        } catch (_) {
          return null;
        }
      }
      const camera = state.camera;
      const size = state.size;
      if (!camera || !size || !size.width || !size.height) return null;

      let mesh = null;
      let best = 0;
      try {
        state.scene.traverse((obj) => {
          if (obj && obj.isInstancedMesh && obj.count > best) {
            best = obj.count;
            mesh = obj;
          }
        });
      } catch (_) {
        return null;
      }
      // Cake particle cloud is GP≈6000; ignore small sparkler/glitter meshes.
      if (!mesh || best < 1200 || !mesh.instanceMatrix) return null;

      try {
        camera.updateMatrixWorld(true);
        mesh.updateMatrixWorld(true);
      } catch (_) {}

      const invCam = camera.matrixWorldInverse && camera.matrixWorldInverse.elements;
      const proj = camera.projectionMatrix && camera.projectionMatrix.elements;
      const worldM = mesh.matrixWorld && mesh.matrixWorld.elements;
      if (!invCam || !proj || !worldM) return null;

      const viewProj = mulMat4Mat4(proj, invCam);
      const arr = mesh.instanceMatrix.array;
      const count = mesh.count | 0;
      // Keep this cheap — cake warming on software GL can starve the intro RAF.
      const step = Math.max(4, Math.floor(count / 420));
      const out = [];
      const margin = 0.08;
      const maxPts = 520;

      for (let i = 0; i < count && out.length < maxPts; i += step) {
        const o = i * 16;
        const lx = arr[o + 12];
        const ly = arr[o + 13];
        const lz = arr[o + 14];
        const wp = mulMat4Point(worldM, lx, ly, lz);
        const clip = mulMat4Point(viewProj, wp.x, wp.y, wp.z);
        if (clip.z < -1.2 || clip.z > 1.2) continue;
        if (clip.x < -1.25 || clip.x > 1.25 || clip.y < -1.25 || clip.y > 1.25) continue;
        const sx = (clip.x * 0.5 + 0.5) * W;
        const sy = (-clip.y * 0.5 + 0.5) * H;
        if (sx < -W * margin || sx > W * (1 + margin)) continue;
        if (sy < -H * margin || sy > H * (1 + margin)) continue;
        out.push({ x: sx, y: sy, wy: wp.y, wx: wp.x, wz: wp.z });
      }
      if (out.length < 80) return null;
      return out;
    }

    /** Fallback cake seats from known v3 la/pp silhouette if live mesh not ready. */
    function sampleFallbackCakeTargets() {
      const pts = [];
      const tiers = 5;
      const cx = W * 0.5;
      const cy = H * 0.58;
      for (let t = 0; t < tiers; t++) {
        const k = t / (tiers - 1);
        // Screen-space cake stack: widest at bottom
        const R = Math.min(W, H) * (0.28 - k * 0.045);
        const y = cy - k * Math.min(H * 0.38, 260);
        const n = 55 + ((1 - k) * 90) | 0;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + t * 0.4;
          const rr = R * (0.72 + (i % 7) * 0.04);
          pts.push({
            x: cx + Math.cos(a) * rr,
            y: y + Math.sin(a) * rr * 0.22,
            wy: 0.2 + k * 4.5,
            wx: Math.cos(a) * rr,
            wz: Math.sin(a) * rr,
          });
        }
      }
      return pts;
    }

    function getCakeTargets(forceLive) {
      const now = performance.now();
      if (!forceLive && liveTargets && liveTargets.length && now - lastTargetAttempt < 900) {
        return liveTargets;
      }
      lastTargetAttempt = now;
      try {
        const live = readLiveCakeScreenTargets();
        if (live && live.length >= 80) {
          liveTargets = live;
          return live;
        }
      } catch (_) {}
      if (liveTargets && liveTargets.length) return liveTargets;
      return sampleFallbackCakeTargets();
    }

    function makeCakeStyleStar(x, y) {
      const roll = Math.random();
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
        brightness = between(86, 96);
      }
      return {
        x,
        y,
        fromX: x,
        fromY: y,
        tx: x,
        ty: y,
        hue,
        brightness,
        alpha: between(0.55, 0.95),
        size: between(1.1, 2.4),
        tw: Math.random() * Math.PI * 2,
        twSpeed: between(0.8, 1.6),
        spin: Math.random() * Math.PI * 2,
        arm: 0,
        r: 0,
        a: Math.random() * Math.PI * 2,
        delay: 0,
        settled: false,
        isLead: false,
        diamond: Math.random() < 0.22,
      };
    }

    function pinSkyStar(src) {
      const s = makeCakeStyleStar(src.x, src.y);
      s.hue = src.hue != null ? src.hue : s.hue;
      s.brightness = src.brightness != null ? src.brightness : s.brightness;
      s.size = Math.max(1.0, (src.size || 2) * 0.55);
      s.alpha = Math.min(1, (src.alpha != null ? src.alpha : 0.8) * 1.1);
      return s;
    }

    function harvestCompanions(forceMore) {
      const pool = [];
      for (const p of particles) {
        if (p.alpha > 0.12 && p.type !== "rocket") pool.push(p);
      }
      for (const sp of sparks) {
        if (sp.alpha > 0.1) pool.push(sp);
      }
      pool.sort((a, b) => (b.alpha || 0) - (a.alpha || 0));
      const want = forceMore ? Math.min(220, pool.length) : Math.min(90, pool.length);
      for (let i = 0; i < want && skyStars.length < MAX_SKY; i++) {
        skyStars.push(pinSkyStar(pool[i]));
      }
    }

    function birthLeadFromField() {
      let best = null;
      let bestScore = -1;
      const cx = W * 0.5;
      const cy = H * 0.42;
      const consider = (p, boost) => {
        if (!p || p.alpha < 0.15) return;
        const dx = p.x - cx;
        const dy = p.y - cy;
        const dist = Math.hypot(dx, dy);
        const score = (p.alpha || 0) * 2 + (p.brightness || 70) / 80 + boost - dist / Math.max(W, 1);
        if (score > bestScore) {
          bestScore = score;
          best = p;
        }
      };
      for (const p of particles) consider(p, p.type === "star" || p.type === "diamond" ? 0.4 : 0);
      for (const sp of sparks) consider(sp, 0.15);
      if (!best) {
        leadStar = makeCakeStyleStar(cx, cy);
      } else {
        leadStar = pinSkyStar(best);
      }
      leadStar.isLead = true;
      // ~+40% brighter / clearer than prior delicate lead (still cake-sparkle scale)
      leadStar.size = Math.max(2.6, leadStar.size * 1.9);
      leadStar.brightness = Math.max(98, leadStar.brightness + 36);
      leadStar.alpha = 1;
      leadStar.diamond = true;
      trail = [{ x: leadStar.x, y: leadStar.y, a: 1 }];
      heartTrail = [];
      // Heart around pact text for the four-sentence phase
      rebuildHeartPath(leadStar.x, leadStar.y);
      leadArc = 0;
    }

    function pushTrail(x, y, sparkleOnly) {
      const last = trail[trail.length - 1];
      const minDist = sparkleOnly ? 4.5 : 2.2;
      if (last && Math.hypot(last.x - x, last.y - y) < minDist) {
        last.x = x;
        last.y = y;
        last.a = 1;
        return;
      }
      trail.push({
        x,
        y,
        a: 1,
        s: sparkleOnly ? between(0.35, 0.85) : between(0.5, 1),
      });
      if (trail.length > MAX_TRAIL) trail.shift();
      for (let i = 0; i < trail.length; i++) {
        trail[i].a = (i + 1) / trail.length;
      }
    }

    /**
     * Framerate-independent heart outline: sample by arc progress so the glitter
     * path accumulates even when the lead moves <1px/frame at 60–120Hz.
     * Never shift() oldest points — the full outline must stay until galaxy dissolve.
     */
    function pushHeartTrail(x, y, prog) {
      const p = Math.max(0, Math.min(1, prog));
      const want = Math.min(HEART_SAMPLES, Math.max(1, Math.floor(p * (HEART_SAMPLES - 1)) + 1));
      while (heartTrail.length < want) {
        const u = heartTrail.length / Math.max(1, HEART_SAMPLES - 1);
        const sp = samplePathByArc(u * pathTotalArc);
        heartTrail.push({
          x: sp.x,
          y: sp.y,
          life: 1,
          s: between(0.5, 1),
          tw: Math.random() * Math.PI * 2,
          gold: Math.random() < 0.72,
        });
      }
      // Tip sparkle follows the live lead
      const tip = heartTrail[heartTrail.length - 1];
      if (tip) {
        tip.x = x;
        tip.y = y;
        tip.life = 1;
      }
      // Keep the whole outline evenly lit until galaxy dissolve (no early-lobe fade).
      const life = 0.92 + p * 0.08;
      for (let i = 0; i < heartTrail.length; i++) heartTrail[i].life = life;
    }

    function triggerShine() {
      lineEl.classList.remove("intro-shiny-run");
      // Force restart so each sentence gets one slow reflection
      void lineEl.offsetWidth;
      lineEl.classList.add("intro-shiny-run");
    }

    let shineSyncedForLine = -1;
    function maybeSyncShineWithStar(sx, sy) {
      if (wordSub !== "hold" || shineSyncedForLine === wordIndex) return;
      const g = heartGeom || computeHeartGeom();
      // Sync once when the lead star passes near the text / heart crown
      if (Math.hypot(sx - g.cx, sy - (g.cy - 10 * (g.sy || 1))) < Math.min(W, H) * 0.22) {
        shineSyncedForLine = wordIndex;
        triggerShine();
      }
    }

    function fitAndShowLine(i, animateIn) {
      const spec = LINES[i];
      if (!spec) return;
      const isFinal = i === LINES.length - 1;
      const base = isFinal ? LINE_FS_FINAL : LINE_FS_REGULAR;
      const narrow = W < 480;
      const g = heartGeom || computeHeartGeom();
      // Width at the lobe band (~full heart width) minus clearance.
      const maxW = Math.max(120, (g.heartW || g.innerW || W * 0.8) * (narrow ? 0.66 : 0.68) - 20);
      let fs = base * (narrow ? 0.92 : 1);
      const minFs = narrow ? 15 : 16;
      lineEl.textContent = spec.text;
      lineEl.style.whiteSpace = "nowrap";
      lineEl.style.fontSize = fs + "px";
      placePactTextInHeart();
      // Measure after fonts are ready; shrink to keep a single readable line inside the heart.
      const applyFit = () => {
        placePactTextInHeart();
        lineEl.style.fontSize = fs + "px";
        let guard = 40;
        while (guard-- > 0 && lineEl.scrollWidth > maxW && fs - 0.5 >= minFs - 1e-6) {
          fs -= 0.5;
          lineEl.style.fontSize = fs + "px";
        }
        if (fs < minFs) {
          fs = minFs;
          lineEl.style.fontSize = fs + "px";
        }
      };
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(applyFit).catch(applyFit);
      }
      applyFit();
      if (animateIn !== false) {
        lineEl.style.opacity = "1";
        lineEl.style.transform = "translateY(0)";
        shineSyncedForLine = -1;
        // Start a shine; may re-trigger when star is nearby
        triggerShine();
      }
      lineShownAt = performance.now();
      wordSub = "in";
    }

    function showLine(i) {
      fitAndShowLine(i, true);
    }

    function hideLine() {
      lineEl.style.opacity = "0";
      lineEl.style.transform = "translateY(-6px)";
      lineEl.classList.remove("intro-shiny-run");
    }

    function snapshotLead() {
      if (!leadStar) return;
      leadStar.fromX = leadStar.x;
      leadStar.fromY = leadStar.y;
    }

    function seedGalaxyFromTrail(opts) {
      // Heart/golden trail dissolves into galaxy center + lead arm phase —
      // do NOT stamp trail points as a visible polyline (that caused streaks / rings).
      const keepHeart = opts && opts.keepHeart;
      const centerOnLead = opts && opts.centerOnLead;
      const g = heartGeom || computeHeartGeom();
      const lx = leadStar ? leadStar.x : g.cx;
      const ly = leadStar ? leadStar.y : g.cy;
      if (centerOnLead && leadStar) {
        // Exact lead position = galaxy center; surrounding stars orbit the parked lead.
        galaxyCx = lx;
        galaxyCy = ly;
      } else {
        // Legacy blend toward screen middle
        galaxyCx = lerp(g.cx, W * 0.5, 0.35);
        galaxyCy = lerp(g.cy, H * 0.4, 0.4);
        galaxyCx = lerp(galaxyCx, lx, 0.25);
        galaxyCy = lerp(galaxyCy, ly, 0.2);
      }
      galaxyHomeCx = galaxyCx;
      galaxyHomeCy = galaxyCy;
      galaxySpin = 0;
      if (leadStar) trail = [{ x: leadStar.x, y: leadStar.y, a: 1 }];
      else trail = [];
      if (!keepHeart) {
        heartTrail = [];
        heartFadeMul = 0;
        heartFadeStart = 0;
      }

      // Clear firework debris entirely — no scattered rainbow remnants
      particles.length = 0;
      sparks.length = 0;
      skyStars.length = 0;

      // Immersive elliptical spiral (~80–85% desktop width); arm streams only —
      // almost no inter-arm haze so dark lanes stay readable (no squared silhouette).
      // Formation seats match pre-birthAtLead (PR #69 / v9): spiral seats, not expand-from-lead.
      const BRANCHES = 4;
      const mobile = W < 520;
      // Independent H/V scale for immersive depth across viewports.
      const rx = W * (mobile ? 0.94 : 0.86);
      const ry = H * (mobile ? 0.52 : 0.44);
      galaxyAspectY = ry / Math.max(1, rx);
      const Rmax = rx;
      // Slight arm asymmetry; ~10–15% thicker than v9 for fuller arms/tails, dark lanes kept.
      const armLen = [0.94, 1.0, 0.84, 0.97];
      const armThick = [1.14, 1.32, 0.96, 1.21];
      // Cake particle palette (exact weights) — champagne-dominant; no cool silver.
      const palette = [
        { rgb: [255, 217, 138], w: 0.48, tone: "champagne" }, // #FFD98A
        { rgb: [255, 206, 122], w: 0.2, tone: "warmGold" }, // #FFCE7A
        { rgb: [255, 230, 176], w: 0.18, tone: "ivory" }, // #FFE6B0
        { rgb: [255, 247, 230], w: 0.14, tone: "warmWhite" }, // #FFF7E6 diamond highlights
      ];
      function pickPalette() {
        // Exact cake particle weights (no silver; warm-white reserved by weight for highlights).
        let roll = Math.random();
        let acc = 0;
        for (const p of palette) {
          acc += p.w;
          if (roll <= acc) return { rgb: p.rgb.slice(), tone: p.tone };
        }
        return { rgb: palette[0].rgb.slice(), tone: palette[0].tone };
      }
      /** Luxurious flash personality — micro / twinkle / brilliant diamond. */
      function assignFlash(s, layer) {
        const roll = Math.random();
        let tier = "micro";
        if (layer === "diamond") {
          if (roll > 0.82) tier = "brilliant";
          else if (roll > 0.35) tier = "twinkle";
        } else if (layer === "star") {
          if (roll > 0.92) tier = "brilliant";
          else if (roll > 0.55) tier = "twinkle";
        } else if (roll > 0.97) {
          tier = "twinkle";
        }
        s.flashTier = tier;
        if (tier === "brilliant") {
          s.flashSharp = between(26, 48);
          s.flashAmp = between(1.35, 2.05);
          s.twSpeed = between(0.7, 1.35);
        } else if (tier === "twinkle") {
          s.flashSharp = between(18, 30);
          s.flashAmp = between(0.95, 1.35);
          s.twSpeed = between(0.85, 1.55);
        } else {
          s.flashSharp = between(22, 34);
          s.flashAmp = between(0.55, 0.9);
          s.twSpeed = between(0.7, 1.2);
        }
        s.flashPhase = between(0, Math.PI * 2);
      }
      const seeds = [];
      // +10–15% vs v9 arm density for slightly fuller spiral + stardust depth.
      const armCount = mobile ? 3220 : 4370;
      const leadA0 = between(0.35, 2.1);
      for (let i = 0; i < armCount; i++) {
        const arm = i % BRANCHES;
        // Center-weighted for luminous core / inner spiral detail.
        const u = Math.pow(Math.random(), 0.26);
        const maxR = Rmax * armLen[arm];
        // Soft fading tails beyond ~86% of arm length.
        const tail = Math.pow(Math.random(), 1.55);
        const r = lerp(Rmax * 0.012, maxR * (0.84 + 0.16 * tail), u);
        const twist = 3.05 + arm * 0.04;
        const armWidth = (0.014 + u * 0.08) * armThick[arm];
        const a =
          leadA0 +
          (arm / BRANCHES) * Math.PI * 2 +
          Math.log(1 + (r / Rmax) * 7.2) * twist +
          between(-armWidth, armWidth);
        const br = r * (0.96 + between(-0.03, 0.05));
        const s = makeCakeStyleStar(
          galaxyCx + Math.cos(a) * br,
          galaxyCy + Math.sin(a) * br * galaxyAspectY
        );
        s.arm = arm;
        s.r = br;
        s.a = a;
        // v9 join cadence — staggered arm reveal (not radius-expand from lead).
        s.join = arm === 0 ? u * 0.12 : 0.03 + u * 0.55 + arm * 0.01;
        s.fromX = s.x;
        s.fromY = s.y;
        const nearCore = 1 - u;
        const tailFade = Math.max(0.55, 1 - Math.pow(Math.max(0, r / maxR - 0.8) / 0.2, 1.35));
        // Mix: fine stardust / visible stars / larger diamond sparkles along arms.
        const sizeRoll = Math.random();
        let layer = "dust";
        if (sizeRoll > 0.76) layer = "diamond";
        else if (sizeRoll > 0.36) layer = "star";
        s.layer = layer;
        if (layer === "dust") {
          s.size = between(0.5, 1.0);
          s.alpha0 = Math.min(1, (0.5 + nearCore * 0.35) * tailFade);
          s.brightness = between(90, 104) + nearCore * 10;
          s.diamond = false;
        } else if (layer === "star") {
          s.size = between(1.05, 1.85);
          s.alpha0 = Math.min(1, (0.74 + nearCore * 0.22) * tailFade);
          s.brightness = between(96, 112) + nearCore * 12;
          s.diamond = Math.random() < 0.2;
        } else {
          s.size = between(1.45, 2.4);
          s.alpha0 = Math.min(1, (0.84 + nearCore * 0.16) * tailFade);
          s.brightness = between(104, 122) + nearCore * 10;
          s.diamond = true;
        }
        const picked = pickPalette();
        s.rgb = picked.rgb;
        s.tone = picked.tone;
        s.cool = false;
        s.hue = 42;
        s.depth = between(-0.85, 1);
        assignFlash(s, layer);
        s.alpha = 0; // fully transparent until reveal (no frozen ghost)
        seeds.push(s);
      }

      // Luminous arm stardust streams (fine crystalline dust between brighter points).
      const streamN = mobile ? 1380 : 1955;
      for (let i = 0; i < streamN; i++) {
        const arm = i % BRANCHES;
        const u = Math.pow(Math.random(), 0.4);
        const maxR = Rmax * armLen[arm];
        const r = lerp(Rmax * 0.02, maxR * 0.98, u);
        const armWidth = (0.009 + u * 0.046) * armThick[arm];
        const a =
          leadA0 +
          (arm / BRANCHES) * Math.PI * 2 +
          Math.log(1 + (r / Rmax) * 7.0) * (3.0 + arm * 0.035) +
          between(-armWidth, armWidth);
        const s = makeCakeStyleStar(
          galaxyCx + Math.cos(a) * r,
          galaxyCy + Math.sin(a) * r * galaxyAspectY
        );
        s.arm = arm;
        s.r = r;
        s.a = a;
        s.join = between(0.02, 0.4);
        s.fromX = s.x;
        s.fromY = s.y;
        const nearCore = 1 - u;
        s.layer = "dust";
        s.alpha0 = Math.min(1, between(0.42, 0.72) * (0.65 + nearCore * 0.35));
        s.size = between(0.42, 0.95);
        const picked = pickPalette();
        s.rgb = picked.rgb;
        s.tone = picked.tone;
        s.cool = false;
        s.hue = 43;
        s.brightness = between(92, 110) + nearCore * 8;
        s.depth = between(-1, 1);
        s.diamond = Math.random() < 0.06;
        assignFlash(s, s.diamond ? "star" : "dust");
        s.alpha = 0;
        seeds.push(s);
      }

      // Luminous inner spiral detail so the center isn't hollow around the lead.
      const coreN = mobile ? 550 : 805;
      for (let i = 0; i < coreN; i++) {
        const arm = i % BRANCHES;
        const u = Math.pow(Math.random(), 0.55);
        const r = lerp(Rmax * 0.01, Rmax * 0.28, u);
        const armWidth = (0.011 + (1 - u) * 0.055) * armThick[arm];
        const a =
          leadA0 +
          (arm / BRANCHES) * Math.PI * 2 +
          Math.log(1 + (r / Math.max(1, Rmax * 0.28)) * 4.2) * 2.4 +
          between(-armWidth, armWidth);
        const s = makeCakeStyleStar(
          galaxyCx + Math.cos(a) * r,
          galaxyCy + Math.sin(a) * r * galaxyAspectY
        );
        s.arm = arm;
        s.r = r;
        s.a = a;
        s.join = between(0.0, 0.18);
        s.fromX = s.x;
        s.fromY = s.y;
        const coreRoll = Math.random();
        s.layer = coreRoll < 0.52 ? "dust" : coreRoll < 0.82 ? "star" : "diamond";
        if (s.layer === "dust") {
          s.size = between(0.55, 1.05);
          s.alpha0 = between(0.58, 0.88);
          s.brightness = between(96, 112);
          s.diamond = false;
        } else if (s.layer === "star") {
          s.size = between(1.1, 1.9);
          s.alpha0 = between(0.8, 0.98);
          s.brightness = between(104, 118);
          s.diamond = Math.random() < 0.28;
        } else {
          s.size = between(1.5, 2.45);
          s.alpha0 = between(0.9, 1);
          s.brightness = between(110, 124);
          s.diamond = true;
        }
        const picked = pickPalette();
        s.rgb = picked.rgb;
        s.tone = picked.tone;
        s.cool = false;
        s.hue = 42;
        s.depth = between(-0.4, 1);
        assignFlash(s, s.layer);
        s.alpha = 0;
        seeds.push(s);
      }

      // Tiny residual ambient (kept sparse so silhouette stays spiral, not square).
      const ambientN = mobile ? 8 : 12;
      for (let i = 0; i < ambientN; i++) {
        const u = Math.pow(Math.random(), 0.7);
        const r = lerp(Rmax * 0.12, Rmax * 0.72, u);
        const a = Math.random() * Math.PI * 2;
        const s = makeCakeStyleStar(
          galaxyCx + Math.cos(a) * r * between(0.85, 1),
          galaxyCy + Math.sin(a) * r * galaxyAspectY * between(0.85, 1)
        );
        s.arm = i % BRANCHES;
        s.r = r;
        s.a = a;
        s.join = 0.15 + u * 0.5;
        s.fromX = s.x;
        s.fromY = s.y;
        s.alpha0 = between(0.03, 0.07);
        s.size = between(0.16, 0.4);
        const picked = pickPalette();
        s.rgb = picked.rgb;
        s.tone = picked.tone;
        s.cool = false;
        s.hue = 42;
        s.brightness = between(72, 88);
        s.depth = between(-1, 0.4);
        s.diamond = false;
        assignFlash(s, "dust");
        s.alpha = 0;
        seeds.push(s);
      }

      skyStars = seeds;
      if (leadStar) {
        leadStar.arm = 0;
        // Parked at galaxy center — brightest nucleus, not an orbiting arm tip.
        leadStar.r = 0;
        leadStar.a = 0;
        leadStar.x = galaxyCx;
        leadStar.y = galaxyCy;
        leadStar.join = 0;
        leadStar.size = Math.max(leadStar.size, 2.35);
        leadStar.hue = 44;
        leadStar.rgb = [255, 217, 138]; // champagne #FFD98A
        leadStar.tone = "champagne";
        leadStar.cool = false;
        leadStar.brightness = Math.max(108, leadStar.brightness || 108);
        leadStar.alpha = 1;
        leadStar.diamond = true;
      }
    }

    function updateGalaxy(elapsed, now) {
      const grow = Math.min(1, elapsed / GALAXY_GROW_MS);
      // Time-based spin — lastGalaxyNow must NOT be stamped by callers before this runs
      const tnow = now || performance.now();
      const dt =
        lastGalaxyNow > 0 ? Math.min(0.08, Math.max(0.008, (tnow - lastGalaxyNow) / 1000)) : 0.016;
      lastGalaxyNow = tnow;
      galaxySpin += dt * 0.58;
      const POW = 0.72;
      if (leadStar) updateLeadAlongPath(dt);
      for (const s of skyStars) {
        const j = s.join != null ? s.join : 0;
        const arm = s.arm || 0;
        // Always advance orbit so particles are already moving when they become visible.
        s.a += dt * (0.22 + arm * 0.04);
        const ang = s.a + galaxySpin * (1 + arm * 0.035);
        if (grow < j) {
          // Fully transparent until reveal — no faint frozen full-spiral ghost.
          // Hold near-seat radius while spinning (v9 formation, not expand-from-lead).
          const rrWait = (s.r || 0) * Math.pow(0.92, POW);
          s.x = galaxyCx + Math.cos(ang) * rrWait;
          s.y = galaxyCy + Math.sin(ang) * rrWait * galaxyAspectY;
          s.fromX = s.x;
          s.fromY = s.y;
          s.alpha = 0;
          s.tw += dt * 2.35 * (s.twSpeed || 1);
          continue;
        }
        const local = Math.min(1, (grow - j) / 0.28);
        const rr = (s.r || 0) * Math.pow(0.92 + 0.08 * local, POW);
        const tx = galaxyCx + Math.cos(ang) * rr;
        const ty = galaxyCy + Math.sin(ang) * rr * galaxyAspectY;
        if (local < 1) {
          s.x = lerp(s.fromX != null ? s.fromX : s.x, tx, easeOutCubic(local));
          s.y = lerp(s.fromY != null ? s.fromY : s.y, ty, easeOutCubic(local));
        } else {
          s.x = tx;
          s.y = ty;
        }
        // Fade from fully transparent → seeded brightness (no ghost ramp).
        const baseA = s.alpha0 != null ? s.alpha0 : 0.85;
        s.alpha = Math.min(1, baseA * easeOutCubic(local));
        if (s.brightness0 == null) s.brightness0 = s.brightness != null ? s.brightness : 100;
        s.brightness = s.brightness0;
        s.tw += dt * 2.35 * (s.twSpeed || 1);
      }
      // Keep cover — cake stays particle-blacked (no premature silhouette)
      veilAlpha = Math.max(0.78, 1 - grow * 0.12);
      veil.style.opacity = String(veilAlpha);
      root.style.background = "#070b18";
    }

    function warmLiveTargetsAsync() {
      if (!cakeReady || liveTargets) return;
      if (performance.now() - lastTargetAttempt < 1500) return;
      lastTargetAttempt = performance.now();
      // Off the intro RAF so a slow InstancedMesh walk can't freeze the galaxy.
      window.setTimeout(() => {
        try {
          getCakeTargets(true);
        } catch (_) {}
      }, 0);
    }

    let settleUsedFallback = false;

    function assignSettleTargets(opts) {
      const keepProgress = !!(opts && opts.keepProgress);
      // Prefer already-cached live seats; otherwise silhouette — never block RAF
      // on a fresh heavy mesh walk at the settle boundary.
      const haveLive = liveTargets && liveTargets.length >= 80;
      let targets = haveLive ? liveTargets : sampleFallbackCakeTargets();
      if (!targets || targets.length < 40) targets = sampleFallbackCakeTargets();
      if (!targets || targets.length < 40) return false;
      if (!haveLive) warmLiveTargetsAsync();
      // Widest (lowest) tier first, then sweep up; lead takes TOP last glint.
      const sorted = targets.slice().sort((a, b) => a.wy - b.wy || a.x - b.x);
      const tipPt = readCandleTipScreen();
      const top =
        tipPt != null
          ? { x: tipPt.x, y: tipPt.y, wy: tipPt.wy != null ? tipPt.wy : 999 }
          : targets.reduce((p, c) => (c.wy > p.wy ? c : p), targets[0]);
      const seats = sorted.filter((t) => t !== top);
      // Prefer outer arm stars first for widest tier
      const actors = skyStars.slice().sort((a, b) => {
        return (b.r || 0) - (a.r || 0) || (a.arm || 0) - (b.arm || 0);
      });
      const n = Math.min(actors.length, seats.length);
      for (let i = 0; i < n; i++) {
        const s = actors[i];
        const seat = seats[i];
        // On live retarget mid-settle, retarget from current position so motion stays continuous.
        s.fromX = s.x;
        s.fromY = s.y;
        s.tx = seat.x;
        s.ty = seat.y;
        if (!keepProgress) {
          s.delay = (i / Math.max(1, n - 1)) * 0.72;
          s.settled = false;
        }
        // Gold + diamond glints pick up cake warmth
        if (i % 5 === 0) {
          s.diamond = true;
          s.brightness = Math.max(s.brightness, 86);
        } else if (i % 3 === 0) {
          s.hue = between(40, 48);
          s.brightness = Math.max(s.brightness, 78);
        }
      }
      if (leadStar) {
        leadStar.independent = true;
        leadStar.diamond = true;
        leadStar.brightness = 96;
      }
      settleUsedFallback = !haveLive;
      settleAssigned = true;
      if (!keepProgress) {
        settleStart = performance.now();
        motionElapsed = 0;
      }
      return true;
    }

    /** Capture each star's live spiral state so settle keeps direction/momentum. */
    function captureSpiralMomentum() {
      let maxR0 = 40;
      for (const s of skyStars) {
        if (!Number.isFinite(s.a)) {
          s.a = Math.atan2(s.y - galaxyCy, s.x - galaxyCx);
          if (!Number.isFinite(s.a)) s.a = between(0, Math.PI * 2);
        }
        const liveR = Math.hypot(s.x - galaxyCx, s.y - galaxyCy);
        s.r0 = Math.max(10, Number.isFinite(s.r) && s.r > 4 ? s.r : liveR);
        s.r = s.r0;
        if (s.r0 > maxR0) maxR0 = s.r0;
        // Preserve bright galaxy alphas — never seed from a sub-threshold value
        s.alpha0 = Math.max(0.4, s.alpha0 != null ? s.alpha0 : (s.alpha != null ? s.alpha : 0.85));
        s.alpha = s.alpha0;
        s.brightness0 = Math.max(90, s.brightness != null ? s.brightness : 100);
        s.brightness = s.brightness0;
        // Match galaxy angular rate so motion does not hitch at the boundary
        s.angRate = 0.22 + (s.arm || 0) * 0.04 + between(0, 0.05);
        s.absorbed = false;
        s.settled = false;
      }
      // Outer tails start later; near-core + arm stagger for a whirlpool peel-in.
      for (const s of skyStars) {
        const rNorm = Math.min(1, (s.r0 || 40) / maxR0);
        const armBias = ((s.arm || 0) % 4) * 0.028;
        s.delay = Math.min(0.3, rNorm * 0.24 + armBias + between(0, 0.06));
      }
      if (leadStar) {
        leadStar.absorbCount = 0;
        leadStar.brightness = Math.max(108, leadStar.brightness || 108);
      }
    }

    /** Keep full galaxy turning around the stationary lead (no tip drift yet). */
    function holdGalaxySpin(dt) {
      // Center stays locked on the parked lead; companions orbit it.
      if (leadStar) {
        galaxyCx = leadStar.x;
        galaxyCy = leadStar.y;
      }
      galaxySpin += dt * 0.55;
      for (const s of skyStars) {
        if (!Number.isFinite(s.a)) {
          s.a = Math.atan2(s.y - galaxyCy, s.x - galaxyCx) || between(0, Math.PI * 2);
        }
        if (!(s.r > 4)) s.r = Math.max(12, Math.hypot(s.x - galaxyCx, s.y - galaxyCy));
        s.a += dt * (s.angRate != null ? s.angRate : 0.22 + (s.arm || 0) * 0.04);
        const ang = s.a + galaxySpin * (1 + (s.arm || 0) * 0.035);
        s.x = galaxyCx + Math.cos(ang) * s.r;
        s.y = galaxyCy + Math.sin(ang) * s.r * galaxyAspectY;
        // Stay at seeded brightness through rotation (no dimming on enter hold).
        s.alpha = Math.min(1, Math.max(0.35, s.alpha0 != null ? s.alpha0 : (s.alpha != null ? s.alpha : 0.85)));
        if (s.brightness0 != null) s.brightness = s.brightness0;
        s.tw += dt * 2.35 * (s.twSpeed || 1);
      }
    }

    /**
     * Continuous inward spiral gather: same rotation sense, gradual r→0 whirlpool,
     * companions stay bright, merge into the lead (no residual ring / reverse spin).
     */
    function stepSpiralCompanions(dt, uAll) {
      const tip = readCandleTipScreen();
      const eAll = easeInOut(uAll);
      if (tip) {
        galaxyCx = lerp(galaxyHomeCx, tip.x, eAll);
        galaxyCy = lerp(galaxyHomeCy, tip.y, eAll);
      } else {
        galaxyCx = galaxyHomeCx;
        galaxyCy = galaxyHomeCy;
      }
      // Same direction entire transition — slight controlled accel, never reverse/slow to stop.
      galaxySpin += dt * lerp(0.55, 0.78, easeInCubic(uAll));

      let absorbedN = 0;
      for (const s of skyStars) {
        if (s.absorbed) {
          absorbedN += 1;
          s.alpha = 0;
          s.r = 0;
          continue;
        }
        const delay = s.delay || 0;
        const span = Math.max(0.34, 1 - delay);
        const local = Math.min(1, Math.max(0, (uAll - delay) / span));
        const r0 = s.r0 != null ? s.r0 : Math.max(10, s.r || 40);
        // Whirlpool radius: continuous inward curl that accelerates as arms shorten.
        // (1-local)^k keeps early motion gradual and finishes at 0 — no residual ring.
        const rKeep = Math.pow(1 - local, 1.72);
        s.r = r0 * rKeep;
        // Near-center particles rotate slightly faster with smooth controlled accel.
        const nearFactor = 1 - Math.min(1, Math.max(0, s.r / Math.max(1, r0)));
        const angBoost = 1 + local * 0.75 + nearFactor * 1.35;
        s.a += dt * (s.angRate != null ? s.angRate : 0.25) * angBoost;
        if (s.r < 8 || local >= 0.92) {
          s.absorbed = true;
          s.settled = true;
          s.alpha = 0;
          s.r = 0;
          absorbedN += 1;
          if (leadStar) {
            leadStar.absorbCount = (leadStar.absorbCount || 0) + 1;
            leadStar.brightness = Math.min(138, (leadStar.brightness || 108) + 0.018);
            leadStar.size = Math.min(3.55, (leadStar.size || 2.35) + 0.0018);
          }
          continue;
        }
        const ang = s.a + galaxySpin * (1 + (s.arm || 0) * 0.035);
        s.x = galaxyCx + Math.cos(ang) * s.r;
        s.y = galaxyCy + Math.sin(ang) * s.r * galaxyAspectY;
        // Stay visible/bright inbound (do not dim toward the candle).
        const a0 = s.alpha0 != null ? s.alpha0 : 0.85;
        s.alpha = Math.min(1, Math.max(0.72, a0));
        const b0 = s.brightness0 != null ? s.brightness0 : 100;
        s.brightness = Math.max(b0, b0 * (1 + local * 0.05));
        s.tw += dt * 2.5 * (s.twSpeed || 1);
        if (local > 0.85) s.settled = true;
      }

      if (leadStar) {
        const frac = absorbedN / Math.max(1, skyStars.length);
        leadStar.alpha = 1;
        leadStar.brightness = Math.max(
          leadStar.brightness || 108,
          108 + frac * 30 + (leadStar.absorbCount || 0) * 0.004
        );
        leadStar.size = Math.max(leadStar.size || 2.35, 2.35 + frac * 0.85);
        // Parked nucleus rides the translating galaxy center into the tip.
        leadStar.x = galaxyCx;
        leadStar.y = galaxyCy;
      }
    }

    function trimTrailForSettle(uAll) {
      const trailCap = Math.max(8, Math.round(lerp(MAX_TRAIL, 10, easeInOut(uAll))));
      while (trail.length > trailCap) trail.shift();
      const fade = 0.35 + uAll * 1.1;
      for (let i = 0; i < trail.length; i++) {
        trail[i].a *= 1 - Math.min(0.85, fade * 0.016);
      }
    }

    function updateSettle(now) {
      settleFrames += 1;
      ensureCakeHidden();
      if (document.hidden) return;
      // Occasional demand-frame while R3F is suspended so tip/seats stay fresh.
      if (cakeLoopSuspended && settleFrames % 8 === 0) demandCakeFrame();
      // v10 wall catch-up: keep galaxy→candle pacing even while cake warms.
      const wallBase = settleAssigned ? settleStart : phaseStart;
      const wall = Math.max(0, (now - wallBase) / 1000);
      const prev = motionElapsed;
      {
        const behind = wall - motionElapsed;
        const step = behind > 2.5 ? 0.45 : 0.18;
        motionElapsed = Math.min(wall, motionElapsed + step);
      }
      const frameDt =
        lastGalaxyNow > 0
          ? Math.min(0.05, Math.max(0.008, (now - lastGalaxyNow) / 1000))
          : 0.016;
      void prev;

      // Cake still loading: keep the live galaxy turning — no freeze / hard cut
      if (!settleAssigned) {
        updateGalaxy(motionElapsed * 1000, now);
        if (cakeReady) {
          assignSettleTargets();
        } else {
          warmLiveTargetsAsync();
        }
        // Soft fallback seats only after cake is ready but tip/targets lagged
        if (cakeReady && !settleAssigned && motionElapsed > 2) {
          liveTargets = sampleFallbackCakeTargets();
          assignSettleTargets();
        }
        if (!settleAssigned && cakeReady && (motionElapsed > 8 || settleFrames > 90)) {
          settleAssigned = true;
          settleStart = now;
          motionElapsed = 0;
          galaxyHoldElapsed = 0;
          lastGalaxyNow = now;
        }
        return;
      }

      lastGalaxyNow = now;
      const tip = readCandleTipScreen();
      const tipDist =
        tip && leadStar ? Math.hypot(leadStar.x - tip.x, leadStar.y - tip.y) : 999;

      if (leadStar) {
        leadStar.alpha = 1;
        leadStar.brightness = Math.max(leadStar.brightness || 96, 94);
        updateLeadAlongPath(frameDt);
      }

      // Rotate around the parked lead, then time-driven contraction toward the tip.
      if (!spiralCollapseStarted) {
        holdGalaxySpin(frameDt);
        parkLeadAtGalaxyCenter(frameDt);
        galaxyHoldElapsed += frameDt;
        trimTrailForSettle(0.05);
        veilAlpha = Math.max(0.78, 0.9);
        veil.style.opacity = String(veilAlpha);
        root.style.background = "rgba(7,11,24,0.82)";
        const holdReady = galaxyHoldElapsed * 1000 >= GALAXY_HOLD_MS;
        const holdSafety = motionElapsed > 6 || settleFrames > 120;
        if (cakeReady && (holdReady || holdSafety)) {
          spiralCollapseStarted = true;
          spiralCollapseElapsed = 0;
          spiralCollapseStartedAt = now;
          galaxyHomeCx = galaxyCx;
          galaxyHomeCy = galaxyCy;
          captureSpiralMomentum();
        }
        if (settleUsedFallback && cakeReady) {
          warmLiveTargetsAsync();
          if (liveTargets && liveTargets.length >= 80) {
            assignSettleTargets({ keepProgress: true });
          }
        }
        return;
      }

      // v10 spiral: painted-frame dt only (no wall nudge that stretches/compresses feel).
      spiralCollapseElapsed += frameDt;
      const elapsed = spiralCollapseElapsed * 1000;
      // Pure elapsed-time contraction (no leadArcFraction).
      const uAll = Math.min(1, elapsed / SPIRAL_IN_MS);
      if (settleUsedFallback && uAll < 0.35 && cakeReady) {
        warmLiveTargetsAsync();
        if (liveTargets && liveTargets.length >= 80) {
          assignSettleTargets({ keepProgress: true });
        }
      }

      stepSpiralCompanions(frameDt, uAll);
      parkLeadAtGalaxyCenter(frameDt);
      trimTrailForSettle(uAll);

      // Night cover softens slightly but cake stays particle-blacked until ignite
      veilAlpha = Math.max(0.72, 0.92 - uAll * 0.12);
      veil.style.opacity = String(veilAlpha);
      root.style.background = "rgba(7,11,24,0.82)";

      const tipDistNow =
        tip && leadStar ? Math.hypot(leadStar.x - tip.x, leadStar.y - tip.y) : tipDist;
      const leadAtCandle = !!(tip && leadStar && tipDistNow < 14);
      let absorbedFrac = 0;
      if (skyStars.length) {
        let absN = 0;
        for (const s of skyStars) if (s.absorbed) absN += 1;
        absorbedFrac = absN / skyStars.length;
      }
      // Ignite once lead is on the tip and the whirlpool has mostly gathered (overlap finishes the rest).
      // Tip-required paths only — no tip-less premature beginIgnite (v10 choreography).
      const spiralReady = absorbedFrac >= 0.8 || uAll >= 0.96;
      if (cakeReady && leadAtCandle && spiralReady && settleFrames >= 8) {
        beginIgnite();
      } else if (cakeReady && tip && leadStar && uAll >= 0.98 && tipDistNow < 28 && settleFrames >= 20) {
        beginIgnite();
      } else if (cakeReady && tip && leadStar && leadAtCandle && elapsed > SPIRAL_IN_MS + 200) {
        beginIgnite();
      } else if (cakeReady && tip && leadStar && tipDistNow < 48 && elapsed > SPIRAL_IN_MS + 2500) {
        beginIgnite();
      } else if (cakeReady && motionElapsed > SETTLE_MS / 1000 + 18 && settleFrames >= 60) {
        // Last-resort only — normal path must be ignite-done.
        finishHandoff("settle-timeout");
      }
    }

    function beginIgnite() {
      if (phase === "ignite" || finished) return;
      // Cake must paint again under the ignite / height reveal.
      restoreCakeLoop("ignite");
      // Do NOT force-jump the star — it already reached the tip in settle.
      const tip = readCandleTipScreen();
      if (tip && leadStar) {
        igniteFlash = 1;
      }
      // Do not crush companion alphas — overlap fade happens in updateIgnite
      for (const s of skyStars) {
        if (s.alpha != null && s.alpha > 0) s.alpha = Math.max(0.18, s.alpha);
      }
      setPhase("ignite");
      igniteProgress = 0;
      // Ensure candle dims are ready; then igniteCakeFromCandle lights them
      if (!candleDimmed) applyCakeIntroDim(true);
      refreshParticleLitState(true);
      document.documentElement.classList.add("intro-cake-igniting");
      document.documentElement.classList.remove("intro-cake-dimming");
    }

    function updateIgnite(now) {
      const elapsed = now - phaseStart;
      const dt = Math.min(0.05, Math.max(0.012, lastGalaxyNow > 0 ? (now - lastGalaxyNow) / 1000 : 0.016));
      lastGalaxyNow = now;
      igniteProgress = Math.min(1, elapsed / IGNITE_MS);
      igniteFlash = Math.max(0, igniteFlash - 0.035);
      igniteCakeFromCandle(igniteProgress);
      if (leadStar) {
        const tip = readCandleTipScreen();
        if (tip) {
          // Gentle merge into candle sparkle — no hard snap
          leadStar.x = lerp(leadStar.x, tip.x, 0.18);
          leadStar.y = lerp(leadStar.y, tip.y, 0.18);
          galaxyCx = lerp(galaxyCx, tip.x, 0.12);
          galaxyCy = lerp(galaxyCy, tip.y, 0.12);
        }
        // Fade lead into the live candle glint
        const hold = CANDLE_HOLD_MS / IGNITE_MS;
        leadStar.alpha = igniteProgress < hold ? 1 : Math.max(0, 1 - (igniteProgress - hold) / 0.35);
        leadStar.tw += 0.08;
        pushTrail(leadStar.x, leadStar.y, true);
        for (const t of trail) t.a *= 0.92;
        const trailCap = Math.max(6, Math.round(lerp(24, 6, Math.min(1, elapsed / IGNITE_OVERLAP_MS))));
        while (trail.length > trailCap) trail.shift();
      }
      // Overlap: remaining sparks keep same-direction spiral absorb into lead → sparkler.
      const overlapU = Math.min(1, elapsed / IGNITE_OVERLAP_MS);
      if (overlapU < 1 || skyStars.some((s) => !s.absorbed && (s.alpha || 0) > 0.04)) {
        galaxySpin += dt * lerp(0.62, 0.4, overlapU);
        for (const s of skyStars) {
          if (s.absorbed) continue;
          const nearBoost = 1 + Math.max(0, 1 - Math.min(1, (s.r || 8) / 50)) * 1.25;
          s.a += dt * (s.angRate != null ? s.angRate : 0.25) * nearBoost;
          // Fast continuous inward (whirlpool finish) — no reverse / pause.
          const rr = s.r != null ? s.r : 12;
          s.r = Math.max(0, rr - (55 + rr * 3.2) * dt);
          if (s.r < 6) {
            s.absorbed = true;
            s.alpha = 0;
            s.r = 0;
            if (leadStar) {
              leadStar.absorbCount = (leadStar.absorbCount || 0) + 1;
              leadStar.brightness = Math.min(140, (leadStar.brightness || 108) + 0.02);
              leadStar.size = Math.min(3.6, (leadStar.size || 2.35) + 0.002);
            }
            continue;
          }
          const ang = s.a + galaxySpin * (1 + (s.arm || 0) * 0.035);
          s.x = galaxyCx + Math.cos(ang) * s.r;
          s.y = galaxyCy + Math.sin(ang) * s.r * galaxyAspectY;
          // Stay bright while inbound; vanish only on absorb.
          s.alpha = Math.max(0.62, s.alpha != null ? s.alpha : 0.85);
          if (s.brightness != null) s.brightness = Math.max(92, s.brightness);
          s.tw += dt * 2.2;
        }
      }
      veilAlpha = Math.max(0, 0.4 * (1 - igniteProgress));
      veil.style.opacity = String(veilAlpha);
      root.style.background =
        igniteProgress > 0.2 ? "transparent" : "rgba(7,11,24," + (0.4 * (1 - igniteProgress)).toFixed(3) + ")";
      if (igniteProgress >= 1 && !igniteCompleted) {
        igniteCompleted = true;
        igniteCakeFromCandle(1);
        window.setTimeout(() => finishHandoff("ignite-done"), 480);
      }
    }

    /** Fine tapered four-point rays (cake diamond / anamorphic flare reference). */
    function drawCrystallineRays(rayLen, alpha, warmRgb, flash, opts) {
      // Galaxy cake-gold path: warm cores from particle color (no cool/pure-white axes).
      const goldish = !opts || opts.gold !== false;
      const lwCore = 0.38 + flash * 0.18;
      const lwTip = goldish ? 0.34 : 0.24;
      ctx.lineCap = "round";
      // Colored full-length axes — golden identity through additive blend.
      ctx.globalAlpha = alpha * (goldish ? 0.58 + flash * 0.28 : 0.32 + flash * 0.22);
      ctx.strokeStyle = `rgba(${warmRgb[0]},${warmRgb[1]},${warmRgb[2]},0.98)`;
      ctx.lineWidth = lwTip + (goldish ? 0.1 : 0);
      ctx.beginPath();
      ctx.moveTo(-rayLen, 0);
      ctx.lineTo(rayLen, 0);
      ctx.moveTo(0, -rayLen);
      ctx.lineTo(0, rayLen);
      ctx.stroke();
      // Warm highlight core (lifted from particle color) — never pure white / blue-white.
      const coreR = Math.min(255, warmRgb[0] + 18);
      const coreG = Math.min(255, Math.round(warmRgb[1] * 0.98 + 20));
      const coreB = Math.min(220, Math.round(warmRgb[2] * 0.75 + 48));
      ctx.globalAlpha = alpha * (0.42 + flash * 0.28);
      ctx.strokeStyle = `rgba(${coreR},${coreG},${coreB},0.95)`;
      ctx.lineWidth = lwCore;
      ctx.beginPath();
      ctx.moveTo(-rayLen * 0.42, 0);
      ctx.lineTo(rayLen * 0.42, 0);
      ctx.moveTo(0, -rayLen * 0.42);
      ctx.lineTo(0, rayLen * 0.42);
      ctx.stroke();
      // Subtle diagonal diamond tips on stronger flashes only
      if (flash > 0.4) {
        const d = rayLen * (0.38 + flash * 0.12);
        ctx.globalAlpha = alpha * (goldish ? 0.3 : 0.22) * flash;
        ctx.strokeStyle = `rgba(${warmRgb[0]},${warmRgb[1]},${warmRgb[2]},0.95)`;
        ctx.lineWidth = 0.22;
        ctx.beginPath();
        ctx.moveTo(-d, -d);
        ctx.lineTo(d, d);
        ctx.moveTo(d, -d);
        ctx.lineTo(-d, d);
        ctx.stroke();
      }
    }

    function drawSparklePoint(s) {
      if (!s) return;
      if (s.absorbed) return;
      if (!Number.isFinite(s.x) || !Number.isFinite(s.y)) return;
      const tw = 0.88 + Math.sin(s.tw || 0) * 0.12;
      const depth = s.depth != null ? s.depth : 0;
      // Independent diamond flashes — sharp peaks; amp elongates then recedes with flash.
      const flashWave = Math.max(0, Math.sin((s.flashPhase || 0) + (s.tw || 0) * 0.82));
      const flashRaw = Math.pow(flashWave, s.flashSharp != null ? s.flashSharp : 22);
      const flashAmp = s.flashAmp != null ? s.flashAmp : 1;
      const flash = Math.min(1.35, flashRaw * flashAmp);
      const br = s.brightness != null ? s.brightness : 100;
      const brN = Math.min(1.35, Math.max(0.55, br / 100));
      // Brightness drives visibility; keep collective radiance without soft bokeh wash.
      const a = Math.min(1, (s.alpha != null ? s.alpha : 1) * tw * brN * (1 + flash * 0.48));
      if (a < 0.035) return;
      const depthScale = 1 + depth * 0.12;
      // Smaller sharp points (cut oversized circular bodies); keep lead distinct.
      const size =
        (s.size || 1.6) * depthScale * (s.isLead ? 1.0 : 1.12) * SCALE * (0.9 + brN * 0.18);
      const rgb = s.rgb || [255, 217, 138];
      const tone =
        s.tone ||
        (rgb[2] >= 210 ? "warmWhite" : rgb[2] >= 160 ? "ivory" : rgb[1] >= 210 ? "champagne" : "warmGold");
      const bodyGold = tone === "champagne" || tone === "warmGold";
      const warmWhite = tone === "warmWhite";
      // Keep champagne/gold identity through flash; never bleach toward cool silver-white.
      const lift = flash * (bodyGold ? 12 : warmWhite ? 10 : 14) + (brN - 1) * 10 + depth * 2;
      const warmR = Math.min(255, rgb[0] + lift * (bodyGold ? 0.22 : 0.4));
      const warmG = Math.min(255, rgb[1] * (bodyGold ? 0.97 : 0.98) + lift * (bodyGold ? 0.32 : 0.45));
      // Cap blue so additive "lighter" stacking stays warm gold, not washed white.
      const warmB = bodyGold
        ? Math.min(148, rgb[2] * 0.88 + lift * 0.12)
        : warmWhite
          ? Math.min(210, rgb[2] * 0.9 + lift * 0.18)
          : Math.min(175, rgb[2] * 0.86 + lift * 0.2);
      const hot = flash > 0.55 || (s.diamond && flash > 0.28) || s.flashTier === "brilliant";
      const rr = warmR;
      const gg = warmG;
      const bb = warmB;
      const rayTint = bodyGold
        ? tone === "warmGold"
          ? [255, 206, 122]
          : [255, 217, 138]
        : warmWhite
          ? [255, 247, 230]
          : [255, 230, 176];
      const layer = s.layer || (s.diamond ? "diamond" : size > 2.4 ? "star" : "dust");
      ctx.save();
      ctx.translate(s.x, s.y);
      if (s.isLead) {
        const arm = 4.6 + tw * 2.4 + (s.size || 2.35) * 0.55;
        // Tiny concentrated warm glow only (cut soft radial wash / cool silver).
        ctx.globalAlpha = a * 0.07;
        const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 3.2);
        glow.addColorStop(0, "rgba(255,247,230,0.9)");
        glow.addColorStop(1, "rgba(255,217,138,0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
        ctx.fill();
        drawCrystallineRays(arm, a, [255, 217, 138], Math.max(0.55, flash), { gold: true });
        ctx.globalAlpha = Math.min(1, a * 1.05);
        ctx.fillStyle = "#FFD98A";
        drawDiamond(0, 0, 1.85 + (s.size || 2.35) * 0.12);
        ctx.fill();
        // Smallest brightest diamond reflection — warm white, not cool pure white.
        ctx.globalAlpha = Math.min(1, a * 1.1);
        ctx.fillStyle = "#FFF7E6";
        ctx.beginPath();
        ctx.arc(0, 0, 0.62, 0, Math.PI * 2);
        ctx.fill();
      } else if (layer === "diamond" || s.diamond || hot) {
        // Cake-like crystalline sparkle: warm body + fine tapered rays; tiny warm-white pin.
        const coreR = Math.max(0.5, size * 0.2);
        const ray =
          Math.max(2.4, size * 1.55) * (0.9 + flash * (0.55 + (s.flashTier === "brilliant" ? 0.55 : 0.35)));
        if (flash > 0.3) {
          ctx.globalAlpha = a * (0.03 + flash * 0.045);
          const glowR = Math.max(1.15, coreR * (1.7 + flash * 0.55));
          const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, glowR);
          glow.addColorStop(0, `rgba(${rayTint[0]},${rayTint[1]},${rayTint[2]},0.78)`);
          glow.addColorStop(1, `rgba(${rayTint[0]},${rayTint[1]},${rayTint[2]},0)`);
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(0, 0, glowR, 0, Math.PI * 2);
          ctx.fill();
        }
        drawCrystallineRays(ray, a, rayTint, Math.max(0.35, flash), { gold: true });
        // Warm golden collar so identity survives flash under additive blend.
        ctx.globalAlpha = Math.min(1, a * (0.88 + flash * 0.12));
        ctx.fillStyle = `rgba(${rr},${gg},${bb},1)`;
        ctx.beginPath();
        ctx.arc(0, 0, coreR * 1.12, 0, Math.PI * 2);
        ctx.fill();
        // Near-white only for the smallest brightest diamond reflection.
        if (hot || warmWhite || flash > 0.4) {
          ctx.globalAlpha = Math.min(1, a * (0.95 + flash * 0.15));
          ctx.fillStyle = "#FFF7E6";
          ctx.beginPath();
          ctx.arc(0, 0, coreR * 0.48, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (layer === "star") {
        // Small concentrated star — champagne / warm-gold core + fine micro-rays.
        const coreR = Math.max(0.48, size * 0.24);
        drawCrystallineRays(
          Math.max(1.5, size * 0.9) * (0.75 + flash * 0.45),
          a * (0.55 + flash * 0.35),
          rayTint,
          Math.max(0.2, flash),
          { gold: true }
        );
        ctx.globalAlpha = a;
        ctx.fillStyle = `rgba(${rr},${gg},${bb},1)`;
        ctx.beginPath();
        ctx.arc(0, 0, coreR, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = Math.min(1, a * 0.95);
        ctx.fillStyle =
          tone === "warmGold" ? "#FFCE7A" : tone === "warmWhite" ? "#FFF7E6" : tone === "ivory" ? "#FFE6B0" : "#FFD98A";
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(0.25, coreR * 0.42), 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Fine stardust — sharp crystalline points, not soft bokeh discs.
        ctx.globalAlpha = a;
        ctx.fillStyle = `rgba(${rr},${gg},${bb},1)`;
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(0.35, size * 0.24), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    function drawTrail() {
      ctx.save();
      // Persistent golden heart outline (soft stroke + cake-style sparkles)
      // heartFadeMul dissolves the completed heart into the forming galaxy.
      if (heartTrail.length > 1 && heartFadeMul > 0.02) {
        const tNow = performance.now() * 0.001;
        const fade = heartFadeMul;
        // Delicate continuous gold ribbon under the glitter
        ctx.globalAlpha = 0.4 * fade;
        ctx.strokeStyle = "rgba(255, 214, 140, 0.98)";
        ctx.lineWidth = 1.55;
        ctx.lineJoin = "round";
        ctx.lineCap = "round";
        ctx.beginPath();
        for (let i = 0; i < heartTrail.length; i++) {
          const pt = heartTrail[i];
          if (i === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        // Close the cleft when the outline is complete
        if (heartTrail.length >= HEART_SAMPLES - 1) {
          ctx.lineTo(heartTrail[0].x, heartTrail[0].y);
        }
        ctx.stroke();
        for (let i = 0; i < heartTrail.length; i++) {
          const pt = heartTrail[i];
          const tw = 0.78 + Math.sin((pt.tw || 0) + tNow * 3.2) * 0.22;
          const alpha = (pt.life || 0) * 0.78 * (pt.s || 1) * tw * fade;
          if (alpha < 0.03) continue;
          const sz = (0.95 + (pt.s || 1) * 0.55) * (0.9 + tw * 0.15);
          ctx.globalAlpha = alpha;
          ctx.fillStyle = pt.gold
            ? "hsla(42, 95%, 78%, 1)"
            : "hsla(48, 92%, 93%, 1)";
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, sz * 0.7, 0, Math.PI * 2);
          ctx.fill();
          if (pt.gold && alpha > 0.22) {
            const g = sz * 1.35;
            ctx.globalAlpha = alpha * 0.65;
            ctx.strokeStyle = "hsla(44, 92%, 90%, 1)";
            ctx.lineWidth = 0.55;
            ctx.beginPath();
            ctx.moveTo(pt.x - g, pt.y);
            ctx.lineTo(pt.x + g, pt.y);
            ctx.moveTo(pt.x, pt.y - g);
            ctx.lineTo(pt.x, pt.y + g);
            ctx.stroke();
          }
        }
      }
      if (trail.length >= 1) {
        for (let i = 0; i < trail.length; i++) {
          const pt = trail[i];
          const age = 1 - i / Math.max(1, trail.length); // older = smaller / dimmer
          const alpha = (pt.a || 0) * 0.42 * (pt.s || 1) * (0.25 + age * 0.75);
          if (alpha < 0.015) continue;
          const sz = lerp(0.9, 0.2, age);
          ctx.globalAlpha = alpha;
          ctx.fillStyle = "hsla(44, 90%, 94%, 1)";
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, sz, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    function drawIgniteFlash() {
      if (igniteFlash < 0.04 || !leadStar) return;
      const a = igniteFlash;
      const size = 5 + a * 9;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.translate(leadStar.x, leadStar.y);
      ctx.globalAlpha = a * 0.85;
      ctx.strokeStyle = "rgba(255,248,230,0.95)";
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(-size * 1.5, 0);
      ctx.lineTo(size * 1.5, 0);
      ctx.moveTo(0, -size * 1.5);
      ctx.lineTo(0, size * 1.5);
      ctx.stroke();
      ctx.globalAlpha = a;
      ctx.fillStyle = "#fffef8";
      ctx.beginPath();
      ctx.arc(0, 0, 1.6 + a * 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function revealControls() {
      if (controlsRevealed) return;
      controlsRevealed = true;
      resetCakeMaterials();
      document.documentElement.classList.remove("intro-cake-warming", "intro-cake-dimming", "intro-cake-igniting");
      document.documentElement.classList.add("intro-cake-ready");
      window.setTimeout(() => {
        document.documentElement.classList.remove("intro-cake-ready");
        const st = document.getElementById("intro-handoff-style");
        if (st) st.remove();
      }, 1600);
    }

    function finishHandoff(reason) {
      if (finished || phase === "leaving") return;
      if (!musicCueStarted) cueMusicAtHeart();
      restoreCakeLoop(reason || "handoff");
      try {
        window.__introHandoffReason = reason || phase || "unknown";
      } catch (_) {}
      phase = "leaving";
      hideLine();
      // Already on live cake — punch through; no freeze/hold timer.
      root.style.background = "transparent";
      veilAlpha = 0;
      veil.style.opacity = "0";
      let start = performance.now();
      const fadeStars = () => {
        const t = Math.min(1, (performance.now() - start) / FADE_MS);
        const e = easeOutCubic(t);
        for (const s of skyStars) s.alpha *= 1 - e * 0.08;
        if (leadStar) leadStar.alpha *= 1 - e * 0.06;
        for (const tr of trail) tr.a *= 1 - e * 0.1;
        root.style.opacity = String(1 - e * 0.92);
        if (t < 1) {
          drawSequence();
          requestAnimationFrame(fadeStars);
          return;
        }
        finished = true;
        alive = false;
        cancelAnimationFrame(raf);
        silenceAllSfx();
        window.removeEventListener("resize", resize);
        document.removeEventListener("visibilitychange", onIntroVisibility);
        document.removeEventListener("freeze", onIntroFreeze);
        document.removeEventListener("resume", onIntroResume);
        window.removeEventListener("pageshow", onIntroResume);
        if (!igniteCompleted && !controlsRevealed) resetCakeMaterials();
        revealControls();
        root.remove();
        window.__BIRTHDAY_INTRO_DONE = true;
        // Cake AudioPlayer owns recovery after handoff; drop intro gesture hooks.
        if (typeof window.__introMusicCleanup === "function") {
          try {
            window.__introMusicCleanup();
          } catch (_) {}
          window.__introMusicCleanup = null;
        }
      };
      // Ensure cake is running under us
      if (!cakeScriptsInjected) prepCakeEarly();
      requestAnimationFrame(fadeStars);
    }

    function setPhase(next) {
      if (phase === next) return;
      phase = next;
      phaseStart = performance.now();
      lastPhaseChangeAt = performance.now();
      lastPhaseSeen = next;
      if (next === "galaxy" || next === "settle" || next === "ignite") {
        motionElapsed = 0;
        // Leave lastGalaxyNow alone so the next updateGalaxy gets a real dt
        if (next === "galaxy") galaxyFrames = 0;
        if (next === "settle") {
          settleFrames = 0;
          spiralCollapseStarted = false;
          spiralCollapseElapsed = 0;
          spiralCollapseStartedAt = 0;
          spiralCollapseStartFrac = 0;
          galaxyHoldElapsed = 0;
        }
        if (next === "ignite") igniteProgress = 0;
      }
    }

    function beginExit() {
      if (phase !== "show") return;
      // Last burst: sparks fade; birth ONE bright lead spark with thin trail
      birthLeadFromField();
      // Soft-kill remaining fireworks field — stop discarded rocket audio first.
      silenceAllSfx();
      for (const p of particles) {
        p.alpha *= 0.55;
        p.decay = (p.decay || 0.02) * 2.5;
      }
      for (const sp of sparks) {
        sp.alpha *= 0.4;
        sp.decay = (sp.decay || 0.03) * 2.2;
      }
      rockets = [];
      snapshotLead();
      wordIndex = 0;
      showLine(0);
      snapshotLead();
      setPhase("words");
      wordsPhaseStart = performance.now();
      handoffWatch = performance.now();
      lastPhaseChangeAt = performance.now();
      lastPhaseSeen = "words";
      // Guitar cues with heart + first sentence (before cake bundle load).
      cueMusicAtHeart();
      // Start cake after the first line is on screen (keeps lead-star motion alive)
      window.setTimeout(() => {
        if (!finished && (phase === "words" || phase === "galaxy" || phase === "settle")) {
          prepCakeEarly();
        }
      }, 700);
    }

    function lineHoldMs() {
      return wordIndex === LINES.length - 1 ? LINE_HOLD_FINAL_MS : LINE_HOLD_MS;
    }

    /** Coherent motion clock: v10 wall catch-up (0.45/0.18), freeze while backgrounded. */
    function advanceMotionClock(now, opts) {
      const maxStep = opts && opts.maxStep != null ? opts.maxStep : 0.05;
      const frameDt =
        lastGalaxyNow > 0
          ? Math.min(maxStep, Math.max(0.008, (now - lastGalaxyNow) / 1000))
          : 0.016;
      if (document.hidden) {
        // Freeze motion while backgrounded — wall clock must not jump the spiral.
        return { dt: 0, frameDt: 0, wall: motionElapsed };
      }
      const wallBase = opts && opts.wallBase != null ? opts.wallBase : phaseStart;
      const wall = Math.max(0, (now - wallBase) / 1000);
      const behind = wall - motionElapsed;
      // v10 pacing: catch up toward wall time; go faster only when badly behind.
      const step = behind > 2.5 ? 0.45 : 0.18;
      const prev = motionElapsed;
      motionElapsed = Math.min(wall, motionElapsed + step);
      return { dt: Math.max(0.008, motionElapsed - prev), frameDt, wall };
    }

    function kickIntroLoop() {
      if (!alive || finished) return;
      // Browsers can drop the pending rAF across freeze/background; re-arm once.
      try {
        cancelAnimationFrame(raf);
      } catch (_) {}
      raf = requestAnimationFrame(loop);
    }

    function onIntroVisibility() {
      if (document.hidden) {
        hiddenAt = performance.now();
        return;
      }
      const now = performance.now();
      if (hiddenAt > 0) {
        // Slide active clocks forward by sleep duration so phases resume in place.
        const slept = Math.max(0, now - hiddenAt);
        hiddenAt = 0;
        phaseStart += slept;
        if (settleStart) settleStart += slept;
        if (wordsPhaseStart) wordsPhaseStart += slept;
        if (heartFadeStart) heartFadeStart += slept;
        if (spiralCollapseStartedAt) spiralCollapseStartedAt += slept;
        lastPhaseChangeAt += slept;
      }
      // Refresh clocks so the next frame does not treat tab-sleep as a giant dt.
      lastGalaxyNow = now;
      lastPaintAt = now;
      resumeMusicIfNeeded();
      if (cakeLoopSuspended) demandCakeFrame();
      kickIntroLoop();
    }

    // Page Lifecycle freeze (mobile Chrome) — same clock slide + rAF re-arm as visibility.
    function onIntroFreeze(e) {
      try {
        if (e && e.persist) e.persist();
      } catch (_) {}
      hiddenAt = performance.now();
    }
    function onIntroResume() {
      if (document.hidden) return;
      onIntroVisibility();
    }

    function advanceSequence(now) {
      if (phase !== lastPhaseSeen) {
        lastPhaseSeen = phase;
        lastPhaseChangeAt = now;
      }
      lastPaintAt = now;
      // Watchdog uses painted activity only (performance.now); pauses while hidden.
      // Normal path must reach ignite-done — this is last-resort only.
      if (!document.hidden && now - lastPhaseChangeAt > HANDOFF_WATCHDOG_MS) {
        finishHandoff("watchdog-stuck:" + phase);
        return;
      }
      if (phase === "words") {
        if (document.hidden) return;
        const elapsed = now - phaseStart;
        const dt = Math.min(0.05, (now - (lastGalaxyNow || now)) / 1000) || 0.016;
        lastGalaxyNow = now;
        ensureCakeHidden();
        updateLeadAlongPath(dt, now);
        if (wordSub === "in") {
          if (elapsed >= LINE_MOVE_MS) {
            wordSub = "hold";
            phaseStart = now;
            snapshotLead();
          }
        } else if (wordSub === "hold") {
          warmLiveTargetsAsync();
          if (elapsed >= lineHoldMs()) {
            // Final sentence ends as the heart closes at the top cleft → galaxy now.
            if (wordIndex === LINES.length - 1) {
              beginHeartToGalaxy(now);
              return;
            }
            wordSub = "out";
            phaseStart = now;
            hideLine();
            snapshotLead();
          }
        } else if (wordSub === "out") {
          if (elapsed >= LINE_FADE_MS) {
            wordIndex += 1;
            if (wordIndex >= LINES.length) {
              // Safety path (should normally enter via final-hold close)
              beginHeartToGalaxy(now);
            } else {
              showLine(wordIndex);
              snapshotLead();
              wordSub = "in";
              phaseStart = now;
            }
          }
        }
        return;
      }
      if (phase === "galaxy") {
        if (document.hidden) return;
        galaxyFrames += 1;
        ensureCakeHidden();
        updateHeartFade(now);
        // v10 catch-up toward wall time (restore original galaxy duration)
        const wall = Math.max(0, (now - phaseStart) / 1000);
        const behind = wall - motionElapsed;
        const step = behind > 2.5 ? 0.45 : 0.18;
        motionElapsed = Math.min(wall, motionElapsed + step);
        // updateGalaxy alone owns lastGalaxyNow (do not stamp it here)
        updateGalaxy(motionElapsed * 1000, now);
        if (motionElapsed * 1000 >= GALAXY_GROW_MS * 0.85 && galaxyFrames >= 12) {
          setPhase("settle");
          settleAssigned = false;
          motionElapsed = 0;
          settleFrames = 0;
          assignSettleTargets();
        }
        return;
      }
      if (phase === "settle") {
        if (document.hidden) return;
        updateSettle(now);
        return;
      }
      if (phase === "ignite") {
        if (document.hidden) return;
        updateIgnite(now);
      }
    }

    function drawSequence() {
      ctx.clearRect(0, 0, W, H);
      // Soft night while cake warms; punch through as veil drops
      if (veilAlpha > 0.02) {
        ctx.fillStyle = `rgba(7,11,24,${0.55 * veilAlpha})`;
        ctx.fillRect(0, 0, W, H);
      }
      // Fading firework remnants during words
      if (phase === "words") {
        ctx.globalCompositeOperation = "lighter";
        for (const p of particles) drawParticle(p);
        for (const sp of sparks) {
          ctx.globalAlpha = sp.alpha * 0.5;
          ctx.fillStyle = `hsla(${sp.hue || 42}, 80%, 70%, 1)`;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, Math.max(0.6, sp.size || 1), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = "source-over";
      }
      // Trail / lead stay additive; dense galaxy field uses source-over so champagne
      // gold does not bleach to white under canvas "lighter" stacking (cake match).
      ctx.globalCompositeOperation = "lighter";
      drawTrail();
      const galaxyWarmField =
        (phase === "galaxy" || phase === "settle" || phase === "ignite" || phase === "leaving") &&
        skyStars.length > 80;
      if (galaxyWarmField) ctx.globalCompositeOperation = "source-over";
      for (const s of skyStars) drawSparklePoint(s);
      if (galaxyWarmField) ctx.globalCompositeOperation = "lighter";
      if (leadStar) drawSparklePoint(leadStar);
      drawIgniteFlash();
      ctx.globalCompositeOperation = "source-over";
    }

    function onActivate() {
      // Clicks unlock audio only — sequence advances on its own timers/recovery.
      unlockAudio();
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
        else if (
          skyStars.length < MAX_SKY &&
          p.y < H * 0.72 &&
          (p.sparkle || p.shape === "star" || p.shape === "diamond")
        ) {
          skyStars.push(pinSkyStar(p));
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
        else if (skyStars.length < MAX_SKY && s.y < H * 0.75) {
          skyStars.push(pinSkyStar(s));
        }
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
      for (const s of skyStars) drawSparklePoint(s);

      ctx.globalCompositeOperation = "source-over";
    }

    // Smoothness probes (stripped of secrets; for QA only).
    const smooth = {
      frames: 0,
      jank50: 0,
      jank33: 0,
      sumDt: 0,
      maxDt: 0,
      phaseEnter: {},
      lastPhase: null,
    };
    window.__introSmoothness = smooth;

    function loop(now) {
      if (!alive) return;
      try {
        if (last > 0) {
          const dtMs = Math.min(250, Math.max(0, now - last));
          smooth.frames += 1;
          smooth.sumDt += dtMs;
          if (dtMs > smooth.maxDt) smooth.maxDt = dtMs;
          if (dtMs > 50) smooth.jank50 += 1;
          if (dtMs > 33) smooth.jank33 += 1;
        }
        if (phase !== smooth.lastPhase) {
          smooth.phaseEnter[phase] = now;
          smooth.lastPhase = phase;
        }
        if (phase === "words" || phase === "galaxy" || phase === "settle" || phase === "ignite") {
          // Soft-decay leftover fireworks during words
          if (phase === "words") {
            for (const p of particles) {
              p.x += (p.vx || 0) * 0.35;
              p.y += (p.vy || 0) * 0.35;
              p.alpha -= (p.decay || 0.02) * 1.8;
            }
            particles = particles.filter((p) => p.alpha > 0.04);
            for (const sp of sparks) {
              sp.x += (sp.vx || 0) * 0.3;
              sp.y += (sp.vy || 0) * 0.3;
              sp.alpha -= (sp.decay || 0.03) * 1.6;
            }
            sparks = sparks.filter((sp) => sp.alpha > 0.04);
          }
          advanceSequence(now);
          if (phase === "leaving") return;
          drawSequence();
          raf = requestAnimationFrame(loop);
          return;
        }
        if (phase === "leaving") return;
        const raw = last ? Math.min(48, now - last) : 16.7;
        last = now;
        const dt = raw / (1000 / 60);
        tick(dt);
        draw();
        raf = requestAnimationFrame(loop);
      } catch (err) {
        try {
          console.error("[intro]", err);
        } catch (_) {}
        raf = requestAnimationFrame(loop);
      }
    }

    let last = 0;

    resize();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onIntroVisibility);
    document.addEventListener("freeze", onIntroFreeze);
    document.addEventListener("resume", onIntroResume);
    window.addEventListener("pageshow", onIntroResume);
    root.addEventListener("click", onActivate);
    root.addEventListener(
      "pointerdown",
      () => {
        unlockAudio();
      },
      { once: true }
    );

    unlockAudio();
    preloadMusic();
    preloadSfx();
    bindMusicRecovery();
    // Warm cake/gesture network during opening fireworks (bounded; never blocks first frame).
    window.setTimeout(prefetchSecondaryAssets, 240);

    if (reduce) {
      // Reduced-motion still needs the animation loop for words→galaxy→handoff.
      // Do not prep cake before beginExit — music must cue at heart, not cake load.
      raf = requestAnimationFrame(loop);
      window.setTimeout(beginExit, 800);
    } else {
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
