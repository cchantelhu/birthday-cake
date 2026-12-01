/**
 * Birthday intro gate — upward-shooting fireworks (Sparkle-style:
 * https://www.sparkle.graphics/guide/fireworks.html) + pact copy.
 * Runs before the R3F cake bundle so the display gets a full frame budget.
 */
(function () {
  function boot() {
  const Wz = 1200;
  const Oh = 4200;
  const TOTAL = 6500;

  const COPY = [
    "I made a little pact with the universe.",
    "It lent me every star in the sky",
    "so I could wish you a happy birthday.",
  ];
  const CLOSING = "May they all shine for you tonight.";

  const CAKE_SCRIPTS = [
    "./src/wish-frames.js?v=116",
    "./assets/index-CZPyPNxJ.js?v=116",
    "./src/wish-layer.js?v=116",
  ];

  const root = document.createElement("div");
  root.id = "intro-gate";
  root.setAttribute("aria-hidden", "false");
  root.style.cssText =
    "position:fixed;inset:0;z-index:1000;background:#070b18;transition:opacity 1.2s ease-out;opacity:1;";

  const canvas = document.createElement("canvas");
  canvas.className = "intro-canvas";
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:manipulation;";
  root.appendChild(canvas);

  const veil = document.createElement("div");
  veil.style.cssText =
    "position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 42%, transparent 46%, rgba(4,6,14,0.72) 100%);";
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
  let sparks = [];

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
    loadCakeBundle();
    window.setTimeout(() => {
      try {
        root.remove();
      } catch (_) {}
    }, Wz + 80);
  }

  function showHint() {
    if (hintShown) return;
    hintShown = true;
    hint.style.opacity = "1";
  }

  function onActivate() {
    if (finished) return;
    if (!hintShown) {
      showHint();
      return;
    }
    finish();
  }

  function launchRocket() {
    const x = W * (0.16 + Math.random() * 0.68);
    const targetY = H * (0.14 + Math.random() * 0.4);
    const hue = Math.random() * 360;
    rockets.push({
      x,
      y: H + 10,
      tx: x + (Math.random() - 0.5) * W * 0.18,
      ty: targetY,
      vx: 0,
      vy: 0,
      speed: 3.2 + Math.random() * 1.6,
      hue,
      trail: [],
      alive: true,
    });
  }

  function explode(x, y, hue) {
    const count = 48 + ((Math.random() * 36) | 0);
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.2;
      const speed = 1.2 + Math.random() * 4.8;
      sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        decay: 0.008 + Math.random() * 0.012,
        hue: hue + (Math.random() - 0.5) * 28,
        size: 1.2 + Math.random() * 1.8,
        trail: [],
      });
    }
    // secondary glitter
    for (let i = 0; i < 18; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.6 + Math.random() * 2.2;
      sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        decay: 0.004 + Math.random() * 0.008,
        hue: hue + 40 + Math.random() * 40,
        size: 0.8 + Math.random(),
        trail: [],
      });
    }
  }

  function tick(dt) {
    spawnAcc += dt;
    if (spawnAcc > 26 && rockets.length < 5) {
      spawnAcc = 0;
      launchRocket();
      if (Math.random() < 0.18) launchRocket();
    }

    for (const r of rockets) {
      if (!r.alive) continue;
      const dx = r.tx - r.x;
      const dy = r.ty - r.y;
      const dist = Math.hypot(dx, dy) || 1;
      r.speed *= Math.pow(1.035, dt);
      r.x += (dx / dist) * r.speed * dt;
      r.y += (dy / dist) * r.speed * dt;
      r.trail.unshift({ x: r.x, y: r.y });
      if (r.trail.length > 10) r.trail.pop();
      if (dist < 8 || r.y <= r.ty) {
        r.alive = false;
        explode(r.x, r.y, r.hue);
      }
    }
    rockets = rockets.filter((r) => r.alive);

    for (const s of sparks) {
      s.trail.unshift({ x: s.x, y: s.y });
      if (s.trail.length > 5) s.trail.pop();
      s.vx *= Math.pow(0.97, dt);
      s.vy *= Math.pow(0.97, dt);
      s.vy += 0.045 * dt;
      s.x += s.vx * dt * 1.7;
      s.y += s.vy * dt * 1.7;
      s.life -= s.decay * dt;
    }
    sparks = sparks.filter((s) => s.life > 0.04);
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
        ctx.lineWidth = 2.2 * (1 - i / r.trail.length * 0.5);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(r.x, r.y, 2.2, 0, Math.PI * 2);
      ctx.fillStyle = `hsl(${r.hue},90%,88%)`;
      ctx.fill();
    }

    for (const s of sparks) {
      for (let i = s.trail.length - 1; i > 0; i--) {
        const a = s.life * (1 - i / s.trail.length) * 0.7;
        ctx.beginPath();
        ctx.moveTo(s.trail[i].x, s.trail[i].y);
        ctx.lineTo(s.trail[i - 1].x, s.trail[i - 1].y);
        ctx.strokeStyle = `hsla(${s.hue},100%,65%,${a})`;
        ctx.lineWidth = s.size * (1 - i / s.trail.length);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      ctx.fillStyle = `hsla(${s.hue},100%,70%,${s.life})`;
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
  skip.addEventListener("click", (ev) => {
    ev.stopPropagation();
    finish();
  });

  if (reduce) {
    showHint();
    window.setTimeout(finish, 1600);
  } else {
    launchRocket();
    launchRocket();
    launchRocket();
    raf = requestAnimationFrame(loop);
    window.setTimeout(showHint, Oh);
    window.setTimeout(finish, TOTAL);
  }
  } // end boot

  if (document.body) boot();
  else document.addEventListener("DOMContentLoaded", boot, { once: true });
})();
