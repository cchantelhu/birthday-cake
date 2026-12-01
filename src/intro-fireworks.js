/**
 * Birthday intro gate — intense multi-variant fireworks (Sparkle-style:
 * https://www.sparkle.graphics/guide/fireworks.html) + pact copy + boom/whistle audio.
 * Runs before the R3F cake bundle so the display gets a full frame budget.
 * Cake scene stays on birthday-cake-v3 baseline (?v=116 scripts).
 */
(function () {
  function boot() {
    const FADE_MS = 1200;
    const HINT_MS = 7000;
    const TOTAL_MS = 12000;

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
    let raf = 0;
    let spawnAcc = 0;
    let rockets = [];
    let particles = [];
    let sparks = [];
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

    // ——— Web Audio fireworks (procedural; no extra asset) ———
    let audioCtx = null;
    let masterGain = null;
    let audioUnlocked = false;

    function ensureAudio() {
      if (audioCtx) return audioCtx;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = 0.32;
      masterGain.connect(audioCtx.destination);
      return audioCtx;
    }

    function unlockAudio() {
      const ac = ensureAudio();
      if (!ac) return;
      if (ac.state === "suspended") ac.resume().catch(() => {});
      audioUnlocked = true;
    }

    function noiseBuffer(duration) {
      const ac = audioCtx;
      const len = Math.max(1, (duration * ac.sampleRate) | 0);
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      return buf;
    }

    function playWhistle() {
      if (!audioUnlocked || !ensureAudio()) return;
      const ac = audioCtx;
      const t0 = ac.currentTime;
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(420 + Math.random() * 180, t0);
      osc.frequency.exponentialRampToValueAtTime(980 + Math.random() * 420, t0 + 0.55);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.09, t0 + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.7);
      osc.connect(g);
      g.connect(masterGain);
      osc.start(t0);
      osc.stop(t0 + 0.75);
    }

    function playBoom(kind) {
      if (!audioUnlocked || !ensureAudio()) return;
      const ac = audioCtx;
      const t0 = ac.currentTime;
      const dur = kind === "crackle" ? 0.55 : kind === "willow" || kind === "brocade" ? 0.9 : 0.7;

      const src = ac.createBufferSource();
      src.buffer = noiseBuffer(dur);
      const filter = ac.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(kind === "crackle" ? 4200 : 900, t0);
      filter.frequency.exponentialRampToValueAtTime(180, t0 + dur * 0.7);
      const g = ac.createGain();
      const peak = kind === "heart" || kind === "flower" ? 0.18 : 0.28;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(peak, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filter);
      filter.connect(g);
      g.connect(masterGain);
      src.start(t0);
      src.stop(t0 + dur);

      // thump body
      const osc = ac.createOscillator();
      const og = ac.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(90 + Math.random() * 40, t0);
      osc.frequency.exponentialRampToValueAtTime(38, t0 + 0.35);
      og.gain.setValueAtTime(0.0001, t0);
      og.gain.exponentialRampToValueAtTime(0.22, t0 + 0.01);
      og.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.4);
      osc.connect(og);
      og.connect(masterGain);
      osc.start(t0);
      osc.stop(t0 + 0.42);

      if (kind === "crackle" || kind === "crossette" || kind === "strobe") {
        for (let i = 0; i < 7; i++) {
          const delay = 0.05 + i * 0.035 + Math.random() * 0.02;
          const csrc = ac.createBufferSource();
          csrc.buffer = noiseBuffer(0.05);
          const cg = ac.createGain();
          cg.gain.setValueAtTime(0.0001, t0 + delay);
          cg.gain.exponentialRampToValueAtTime(0.12, t0 + delay + 0.004);
          cg.gain.exponentialRampToValueAtTime(0.0001, t0 + delay + 0.05);
          const cf = ac.createBiquadFilter();
          cf.type = "highpass";
          cf.frequency.value = 2500 + Math.random() * 3000;
          csrc.connect(cf);
          cf.connect(cg);
          cg.connect(masterGain);
          csrc.start(t0 + delay);
          csrc.stop(t0 + delay + 0.06);
        }
      }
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

    function finish() {
      if (finished) return;
      finished = true;
      alive = false;
      if (raf) cancelAnimationFrame(raf);
      root.style.opacity = "0";
      root.style.pointerEvents = "none";
      root.setAttribute("aria-hidden", "true");
      try {
        if (masterGain && audioCtx) {
          const t = audioCtx.currentTime;
          masterGain.gain.cancelScheduledValues(t);
          masterGain.gain.setValueAtTime(masterGain.gain.value, t);
          masterGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
        }
      } catch (_) {}
      loadCakeBundle();
      window.setTimeout(() => {
        try {
          root.remove();
        } catch (_) {}
        try {
          if (audioCtx) audioCtx.close();
        } catch (_) {}
      }, FADE_MS + 80);
    }

    function showHint() {
      if (hintShown) return;
      hintShown = true;
      hint.style.opacity = "1";
    }

    function onActivate() {
      unlockAudio();
      if (finished) return;
      if (!hintShown) {
        showHint();
        return;
      }
      finish();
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

    function explode(x, y, hue, variant) {
      const kind = variant || nextVariant();
      particles.push(...createBurst(kind, { x, y }, hue));
      playBoom(kind);
    }

    function launchRocket(forcedVariant) {
      const x = W * (0.08 + Math.random() * 0.84);
      const targetY = H * (0.08 + Math.random() * 0.48);
      const hue = Math.random() * 360;
      const variant = forcedVariant || nextVariant();
      rockets.push({
        x,
        y: H + 12,
        tx: x + (Math.random() - 0.5) * W * 0.22,
        ty: targetY,
        speed: 3.6 + Math.random() * 2.4,
        hue,
        variant,
        trail: [],
        alive: true,
      });
      playWhistle();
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
          explode(r.x, r.y, r.hue, r.variant);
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
      particles = particles.filter((p) => p.alpha > 0);

      for (const s of sparks) {
        s.vx *= Math.pow(0.94, dt);
        s.vy *= Math.pow(0.94, dt);
        s.vy += 0.3 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.alpha -= s.decay * dt;
      }
      sparks = sparks.filter((s) => s.alpha > 0);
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

      ctx.globalCompositeOperation = "source-over";
    }

    let last = 0;
    function loop(now) {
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
      finish();
    });

    // Try autoplay (often blocked until gesture; gesture unlocks)
    unlockAudio();

    if (reduce) {
      showHint();
      window.setTimeout(finish, 1600);
    } else {
      // Opening barrage — cycle every requested kind quickly
      for (let i = 0; i < Math.min(8, VARIANTS.length); i++) launchRocket(VARIANTS[i]);
      raf = requestAnimationFrame(loop);
      window.setTimeout(showHint, HINT_MS);
      window.setTimeout(finish, TOTAL_MS);
    }
  } // end boot

  if (document.body) boot();
  else document.addEventListener("DOMContentLoaded", boot, { once: true });
})();
