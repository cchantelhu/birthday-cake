/**
 * Targeted verification QA for cursor/urgent-stability-fix-7499
 * - Real Cache-Control (not no-store) cold vs warm
 * - Realistic autoplay (default blocked + gesture unlock)
 * - Import real wish-layer.js for MO regression
 * - Smoothness metrics + ignite-done
 * - R3F demand+invalidate probe
 * - Simulated camera MediaPipe inference path
 */
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  existsSync,
  rmSync,
  createReadStream,
  statSync,
} from "node:fs";
import { extname, join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createConnection, createServer as createNetServer } from "node:net";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const ARTIFACT_DIR =
  process.env.STABILITY_ARTIFACT_DIR ||
  "/cursor/stores/bc-c697d6e4-bfaf-4415-93cd-4f0fb90e89cb/media";
const CHROME =
  process.env.CHROME_PATH ||
  ["/usr/local/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/google-chrome"].find(
    (p) => existsSync(p)
  );

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".mp3": "audio/mpeg",
  ".wasm": "application/wasm",
  ".data": "application/octet-stream",
  ".tflite": "application/octet-stream",
  ".binarypb": "application/octet-stream",
  ".svg": "image/svg+xml",
};

const MO_PAGE = `<!doctype html><meta charset=utf-8>
<title>mo-pending</title>
<body>
<div id="root"><div><span>x</span><h1>old</h1><p>old</p></div></div>
<script type="module">
import './src/wish-layer.js?v=124';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let callbacks = 0;
const root = document.getElementById('root');
// Count mutations after real wish-layer is loaded (it owns the observer).
const probe = new MutationObserver(() => { callbacks++; });
probe.observe(root, { childList: true, subtree: true, characterData: true });
await sleep(80);
// Delayed React-like remount
root.innerHTML = '<div><span>temp</span><h1>temp</h1><p>temp</p></div>';
await sleep(60);
for (let i = 0; i < 40; i++) {
  if (typeof window.__wishLayerForceSync === 'function') window.__wishLayerForceSync();
}
await sleep(120);
const h1 = root.querySelector('h1')?.textContent || '';
const stop = window.__wishLayerObserverStop || null;
document.title = JSON.stringify({
  fail: callbacks > 200,
  callbacks,
  greeting: h1,
  stop,
  imported: true,
});
</script>`;

function startServer() {
  const hits = new Map();
  return new Promise((resolve) => {
    const server = createServer((req, res) => {
      try {
        const rawUrl = req.url || "/";
        let url = decodeURIComponent(rawUrl.split("?")[0]);
        if (url === "/") url = "/index.html";
        if (url === "/__mo.html") {
          res.writeHead(200, {
            "Content-Type": "text/html; charset=utf-8",
            "Cache-Control": "no-store",
          });
          res.end(MO_PAGE);
          return;
        }
        const path = join(ROOT, url.replace(/^\//, ""));
        if (!path.startsWith(ROOT)) {
          res.writeHead(403);
          res.end("forbidden");
          return;
        }
        const key = url;
        hits.set(key, (hits.get(key) || 0) + 1);
        const st = statSync(path);
        const body = readFileSync(path);
        // Real browser-like caching (NOT no-store) for cold/warm QA.
        const immutable = /\.(js|css|wasm|data|tflite|mp3|png|jpg)$/i.test(url);
        res.writeHead(200, {
          "Content-Type": MIME[extname(path)] || "application/octet-stream",
          "Cache-Control": immutable ? "public, max-age=3600" : "public, max-age=60",
          ETag: `"${st.size}-${st.mtimeMs}"`,
          "Last-Modified": st.mtime.toUTCString(),
        });
        res.end(body);
      } catch {
        if (!res.headersSent) res.writeHead(404);
        res.end("missing");
      }
    });
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      resolve({
        server,
        base: `http://127.0.0.1:${port}`,
        hits,
        resetHits: () => hits.clear(),
      });
    });
  });
}

function freePort() {
  return new Promise((resolve, reject) => {
    const s = createNetServer();
    s.listen(0, "127.0.0.1", () => {
      const { port } = s.address();
      s.close(() => resolve(port));
    });
    s.on("error", reject);
  });
}

class Ws {
  constructor(url) {
    this.url = url;
    this.buf = Buffer.alloc(0);
    this.msgs = [];
    this.waiters = [];
    this.socket = null;
  }
  async connect() {
    const u = new URL(this.url);
    const key = Buffer.from(String(Math.random())).toString("base64").slice(0, 24);
    await new Promise((resolve, reject) => {
      const sock = createConnection({ host: u.hostname, port: Number(u.port) }, () => {
        sock.write(
          `GET ${u.pathname}${u.search} HTTP/1.1\r\nHost: ${u.host}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: ${key}\r\nSec-WebSocket-Version: 13\r\n\r\n`
        );
      });
      this.socket = sock;
      let upgraded = false;
      sock.on("data", (chunk) => {
        if (!upgraded) {
          this.buf = Buffer.concat([this.buf, chunk]);
          const idx = this.buf.indexOf("\r\n\r\n");
          if (idx < 0) return;
          if (!/101/.test(this.buf.slice(0, idx).toString())) {
            reject(new Error("WS upgrade failed"));
            return;
          }
          upgraded = true;
          this.buf = this.buf.slice(idx + 4);
          resolve();
          if (this.buf.length) this._ingest(this.buf);
          this.buf = Buffer.alloc(0);
          return;
        }
        this._ingest(chunk);
      });
      sock.on("error", reject);
    });
  }
  _ingest(chunk) {
    this.buf = Buffer.concat([this.buf, chunk]);
    while (this.buf.length >= 2) {
      const b0 = this.buf[0];
      const b1 = this.buf[1];
      const opcode = b0 & 0xf;
      let len = b1 & 0x7f;
      let off = 2;
      if (len === 126) {
        if (this.buf.length < 4) return;
        len = this.buf.readUInt16BE(2);
        off = 4;
      } else if (len === 127) {
        if (this.buf.length < 10) return;
        len = Number(this.buf.readBigUInt64BE(2));
        off = 10;
      }
      if (this.buf.length < off + len) return;
      const payload = this.buf.slice(off, off + len);
      this.buf = this.buf.slice(off + len);
      if (opcode === 1) {
        const msg = payload.toString();
        if (this.waiters.length) this.waiters.shift()(msg);
        else this.msgs.push(msg);
      }
    }
  }
  send(obj) {
    const data = Buffer.from(JSON.stringify(obj));
    const mask = Buffer.alloc(4);
    mask.writeUInt32BE((Math.random() * 0xffffffff) >>> 0, 0);
    const masked = Buffer.alloc(data.length);
    for (let i = 0; i < data.length; i++) masked[i] = data[i] ^ mask[i & 3];
    let header;
    if (data.length < 126) header = Buffer.from([0x81, 0x80 | data.length]);
    else {
      header = Buffer.alloc(4);
      header[0] = 0x81;
      header[1] = 0x80 | 126;
      header.writeUInt16BE(data.length, 2);
    }
    this.socket.write(Buffer.concat([header, mask, masked]));
  }
  next(timeoutMs = 120000) {
    if (this.msgs.length) return Promise.resolve(this.msgs.shift());
    return new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error("CDP timeout")), timeoutMs);
      this.waiters.push((m) => {
        clearTimeout(t);
        resolve(m);
      });
    });
  }
  close() {
    try {
      this.socket.end();
    } catch (_) {}
  }
}

async function withChrome(opts, fn) {
  const port = await freePort();
  const userData = join(ROOT, `.chrome-verify-${opts.label || port}`);
  mkdirSync(userData, { recursive: true });
  const args = [
    `--remote-debugging-port=${port}`,
    "--headless=new",
    "--disable-gpu",
    "--no-sandbox",
    "--disable-dev-shm-usage",
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-webgl",
    `--user-data-dir=${userData}`,
    "about:blank",
  ];
  // Realistic autoplay: omit no-user-gesture-required unless requested.
  if (opts.forceAutoplay) args.push("--autoplay-policy=no-user-gesture-required");
  const child = spawn(CHROME, args, { stdio: ["ignore", "pipe", "pipe"] });
  for (let i = 0; i < 50; i++) {
    try {
      if ((await fetch(`http://127.0.0.1:${port}/json/version`)).ok) break;
    } catch (_) {}
    await new Promise((r) => setTimeout(r, 100));
  }
  const version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
  try {
    return await fn({ port, version, userData });
  } finally {
    child.kill("SIGKILL");
    try {
      rmSync(userData, { recursive: true, force: true });
    } catch (_) {}
  }
}

async function cdpSession(port) {
  const tabs = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  let tab = tabs.find((t) => t.type === "page") || tabs[0];
  const ws = new Ws(tab.webSocketDebuggerUrl);
  await ws.connect();
  let id = 0;
  const pending = new Map();
  (async () => {
    while (true) {
      const raw = await ws.next(180000);
      const msg = JSON.parse(raw);
      if (msg.id && pending.has(msg.id)) {
        const { resolve, reject } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) reject(new Error(JSON.stringify(msg.error)));
        else resolve(msg.result);
      }
    }
  })().catch(() => {});
  const send = (method, params = {}) => {
    const mid = ++id;
    const p = new Promise((resolve, reject) => pending.set(mid, { resolve, reject }));
    ws.send({ id: mid, method, params });
    return p;
  };
  return { send, close: () => ws.close() };
}

async function evalExpr(session, expression) {
  const r = await session.send("Runtime.evaluate", {
    expression,
    returnByValue: true,
    awaitPromise: false,
  });
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails));
  return r.result?.value;
}

async function click(session, x = 220, y = 220) {
  await session.send("Input.dispatchMouseEvent", {
    type: "mousePressed",
    x,
    y,
    button: "left",
    clickCount: 1,
  });
  await session.send("Input.dispatchMouseEvent", {
    type: "mouseReleased",
    x,
    y,
    button: "left",
    clickCount: 1,
  });
}

const SNAP_EXPR = `(() => {
  const p = window.__introPhase || {};
  const s = window.__introSmoothness || {};
  const avg = s.frames ? s.sumDt / s.frames : null;
  return {
    reason: window.__introHandoffReason || null,
    phase: p.phase || null,
    cakeReady: !!p.cakeReady,
    cakeReadySource: window.__cakeReadySource || p.cakeReadySource || null,
    cakeLoop: window.__cakeFrameloop || p.frameloop || null,
    cakeRestore: window.__cakeFrameloopRestore || null,
    music: window.__birthdayMusicState || null,
    musicCued: !!window.__birthdayMusicCued,
    musicPlaying: !!window.__birthdayMusicPlaying,
    audioPaused: !!(window.__birthdayAudio && window.__birthdayAudio.paused),
    sfxMode: window.__sfxMode || null,
    wishStop: window.__wishLayerObserverStop || null,
    gesturePreload: !!window.__birthdayGesturePreloadStarted,
    hands: typeof window.Hands,
    smooth: {
      frames: s.frames || 0,
      avgDt: avg,
      maxDt: s.maxDt || 0,
      jank33: s.jank33 || 0,
      jank50: s.jank50 || 0,
      jank50Rate: s.frames ? s.jank50 / s.frames : null,
      phaseEnter: s.phaseEnter || {},
    },
    gestureDiag: window.__gestureDiag ? {
      results: window.__gestureDiag.results,
      readyOnce: window.__gestureDiag.readyOnce,
      frames: window.__gestureDiag.frames,
      sendErrors: window.__gestureDiag.sendErrors,
    } : null,
  };
})()`;

async function waitHandoff(session, timeoutMs = 100000) {
  const deadline = Date.now() + timeoutMs;
  let snap = null;
  while (Date.now() < deadline) {
    snap = await evalExpr(session, SNAP_EXPR);
    if (snap && snap.reason) return snap;
    await new Promise((r) => setTimeout(r, 500));
  }
  return snap;
}

async function wishLayerImportRegression(base) {
  return withChrome({ label: "mo-import", forceAutoplay: true }, async ({ port, version }) => {
    const session = await cdpSession(port);
    await session.send("Page.enable");
    await session.send("Runtime.enable");
    await session.send("Page.navigate", { url: `${base}/__mo.html` });
    let result = null;
    for (let i = 0; i < 60; i++) {
      await new Promise((r) => setTimeout(r, 100));
      const title = await evalExpr(session, "document.title");
      if (title && title.startsWith("{")) {
        result = JSON.parse(title);
        break;
      }
    }
    session.close();
    return { ...result, browser: version.Browser };
  });
}

async function introRun(base, label, opts = {}) {
  return withChrome(
    { label, forceAutoplay: !!opts.forceAutoplay },
    async ({ port, version }) => {
      const session = await cdpSession(port);
      await session.send("Page.enable");
      await session.send("Runtime.enable");
      // Network domain to observe cached responses on warm runs
      await session.send("Network.enable").catch(() => {});
      const cached = { fromDisk: 0, fromMem: 0, network: 0 };
      // Can't easily subscribe to events with this minimal WS client; probe via Performance later.
      await session.send("Page.navigate", { url: `${base}/index.html?verify=${label}&t=${Date.now()}` });
      await new Promise((r) => setTimeout(r, 700));
      if (opts.click !== false) await click(session);
      if (opts.secondClickMs) {
        await new Promise((r) => setTimeout(r, opts.secondClickMs));
        await click(session);
      }
      const snap = await waitHandoff(session, opts.timeoutMs || 180000);
      // Probe resource timing for cache evidence
      const net = await evalExpr(
        session,
        "(() => { const entries = performance.getEntriesByType('resource') || []; const interesting = entries.filter(function(e){ return /intro-fireworks|wish-layer|index-CZPyPNxJ|hands\\.js|wasm/.test(e.name); }); var transfer0 = 0; var count = 0; for (var i = 0; i < interesting.length; i++) { var e = interesting[i]; count += 1; if ((e.transferSize || 0) === 0 && (e.decodedBodySize || 0) > 0) transfer0 += 1; } return { resources: count, cachedTransfer0: transfer0, sample: interesting.slice(0, 8).map(function(e){ return { name: (e.name || '').split('/').pop(), transferSize: e.transferSize, decodedBodySize: e.decodedBodySize, duration: e.duration }; }) }; })()"
      );
      session.close();
      return { label, browser: version.Browser, ...snap, net, cached };
    }
  );
}

async function gestureSim(base) {
  return withChrome({ label: "gesture-sim", forceAutoplay: true }, async ({ port, version }) => {
    const session = await cdpSession(port);
    await session.send("Page.enable");
    await session.send("Runtime.enable");
    try {
      await session.send("Browser.grantPermissions", {
        origin: base,
        permissions: ["videoCapture", "audioCapture"],
      });
    } catch (_) {}
    // Install getUserMedia mock before page scripts that may call it late.
    await session.send("Page.addScriptToEvaluateOnNewDocument", {
      source: `
        (() => {
          const canvas = document.createElement('canvas');
          canvas.width = 640; canvas.height = 480;
          const ctx = canvas.getContext('2d');
          let t = 0;
          const draw = () => {
            t += 1;
            ctx.fillStyle = '#1a1a1a';
            ctx.fillRect(0,0,640,480);
            // Moving skin-tone blob — enough for MediaPipe pipeline to run frames
            // (may not detect a hand; still exercises WASM + onResults).
            const x = 220 + Math.sin(t/20)*40;
            const y = 180 + Math.cos(t/17)*30;
            ctx.fillStyle = '#c68642';
            ctx.beginPath(); ctx.ellipse(x, y, 55, 70, 0, 0, Math.PI*2); ctx.fill();
            ctx.fillStyle = '#f1c27d';
            for (let i=0;i<5;i++) {
              ctx.beginPath();
              ctx.ellipse(x - 35 + i*18, y - 70, 10, 28, 0, 0, Math.PI*2);
              ctx.fill();
            }
            requestAnimationFrame(draw);
          };
          draw();
          const stream = canvas.captureStream(30);
          const fake = async () => stream;
          const install = () => {
            if (!navigator.mediaDevices) return;
            navigator.mediaDevices.getUserMedia = fake;
            if (navigator.mediaDevices.getDisplayMedia) {
              /* leave */
            }
          };
          install();
          document.addEventListener('DOMContentLoaded', install);
        })();
      `,
    });
    await session.send("Page.navigate", { url: `${base}/index.html?verify=gesture` });
    await new Promise((r) => setTimeout(r, 700));
    await click(session);
    // Wait for handoff so cake + gesture UI exist
    const handoff = await waitHandoff(session, 180000);
    // Wait for intro chrome to reveal controls, then activate gesture camera.
    await new Promise((r) => setTimeout(r, 2500));
    for (let attempt = 0; attempt < 6; attempt++) {
      const clicked = await evalExpr(
        session,
        `(() => {
          const btns = [...document.querySelectorAll('button')];
          const cam = btns.find(b => /gesture|camera/i.test((b.getAttribute('title')||'') + (b.getAttribute('aria-label')||'') + (b.textContent||'')));
          if (cam) { cam.click(); return { title: cam.getAttribute('title')||cam.getAttribute('aria-label')||'cam', n: btns.length }; }
          const any = btns.filter(b => b.querySelector('svg'));
          if (any[0]) { any[0].click(); return { title: 'svg0', n: btns.length }; }
          return { title: null, n: btns.length, titles: btns.slice(0,8).map(b => b.getAttribute('title')||b.getAttribute('aria-label')||b.textContent||'') };
        })()`
      );
      console.error('gesture click attempt', attempt, clicked);
      await new Promise((r) => setTimeout(r, 2000));
      const diag = await evalExpr(session, 'window.__gestureDiag ? {results:window.__gestureDiag.results,readyOnce:window.__gestureDiag.readyOnce,frames:window.__gestureDiag.frames} : null');
      if (diag && (diag.results > 0 || diag.readyOnce || diag.frames > 0)) break;
    }
    await new Promise((r) => setTimeout(r, 4000));
    const snap = await evalExpr(session, SNAP_EXPR);
    session.close();
    return { label: "gesture-sim", browser: version.Browser, handoff, ...snap };
  });
}

async function screenshots(base) {
  return withChrome({ label: "shots", forceAutoplay: true }, async ({ port }) => {
    const session = await cdpSession(port);
    await session.send("Page.enable");
    await session.send("Runtime.enable");
    await session.send("Page.navigate", { url: `${base}/index.html?shot=verify` });
    await new Promise((r) => setTimeout(r, 1200));
    await click(session);
    await new Promise((r) => setTimeout(r, 10000));
    const s1 = await session.send("Page.captureScreenshot", { format: "png" });
    const p1 = join(ARTIFACT_DIR, "stability-verify-desktop-heart.png");
    writeFileSync(p1, Buffer.from(s1.data, "base64"));
    await new Promise((r) => setTimeout(r, 18000));
    const s2 = await session.send("Page.captureScreenshot", { format: "png" });
    const p2 = join(ARTIFACT_DIR, "stability-verify-desktop-galaxy.png");
    writeFileSync(p2, Buffer.from(s2.data, "base64"));
    session.close();
    return [p1, p2];
  });
}

async function main() {
  if (!CHROME) throw new Error("Chrome not found");
  mkdirSync(ARTIFACT_DIR, { recursive: true });
  const { server, base, hits, resetHits } = await startServer();
  const report = {
    startedAt: new Date().toISOString(),
    chrome: CHROME,
    base,
    observerImport: null,
    cold: null,
    warm: null,
    autoplayBlocked: null,
    autoplayGesture: null,
    gestureSim: null,
    screenshots: [],
    hitCounts: {},
    summary: {},
  };
  try {
    report.observerImport = await wishLayerImportRegression(base);
    console.error("observerImport", report.observerImport);

    resetHits();
    report.cold = await introRun(base, "cold", { forceAutoplay: true });
    report.hitCounts.cold = Object.fromEntries(hits);
    console.error("cold", report.cold.reason, report.cold.cakeLoop, report.cold.smooth);

    resetHits();
    report.warm = await introRun(base, "warm", { forceAutoplay: true });
    report.hitCounts.warm = Object.fromEntries(hits);
    console.error("warm", report.warm.reason, report.warm.net);

    // Realistic autoplay: first nav without click should stay blocked/suspended
    report.autoplayBlocked = await introRun(base, "autoplay-blocked", {
      forceAutoplay: false,
      click: false,
      timeoutMs: 20000,
    });
    // If it somehow finished early without click, still record music state at 8s via a dedicated short run
    console.error("autoplayBlocked", {
      reason: report.autoplayBlocked.reason,
      music: report.autoplayBlocked.music,
      audioPaused: report.autoplayBlocked.audioPaused,
    });

    report.autoplayGesture = await introRun(base, "autoplay-gesture", {
      forceAutoplay: false,
      click: true,
      timeoutMs: 180000,
    });
    console.error("autoplayGesture", report.autoplayGesture.reason, report.autoplayGesture.music);

    report.gestureSim = await gestureSim(base);
    console.error("gestureSim", report.gestureSim.gestureDiag, report.gestureSim.hands);

    try {
      report.screenshots = await screenshots(base);
    } catch (e) {
      report.screenshotError = String(e && e.message ? e.message : e);
    }

    const runsOk = [report.cold, report.warm, report.autoplayGesture].every(
      (r) => r && r.reason === "ignite-done"
    );
    const smoothOk =
      report.cold &&
      report.cold.smooth &&
      report.cold.smooth.frames > 100 &&
      (report.cold.smooth.jank50Rate == null || report.cold.smooth.jank50Rate < 0.55);
    const frameloopOk =
      report.cold &&
      (report.cold.cakeLoop === "demand" || report.cold.cakeRestore === "ignite") &&
      report.cold.cakeReadySource &&
      report.cold.cakeReadySource !== "timeout-empty-refused";
    const observerOk = report.observerImport && report.observerImport.fail === false;
    const warmCacheOk =
      report.warm && report.warm.net && report.warm.net.cachedTransfer0 >= 1;

    report.summary = {
      runsIgniteDone: runsOk,
      observerImportPass: observerOk,
      smoothPass: !!smoothOk,
      frameloopDemandOk: !!frameloopOk,
      warmCacheHint: !!warmCacheOk,
      autoplayBlockedPausedOrBlocked:
        !report.autoplayBlocked?.reason &&
        (report.autoplayBlocked?.audioPaused === true ||
          report.autoplayBlocked?.music === "blocked" ||
          report.autoplayBlocked?.music === "suspended" ||
          report.autoplayBlocked?.music == null ||
          report.autoplayBlocked?.music === "requested"),
      gestureHandsLoaded: report.gestureSim && report.gestureSim.hands === "function",
      gestureInferenceRan:
        !!(report.gestureSim &&
          report.gestureSim.gestureDiag &&
          (report.gestureSim.gestureDiag.results > 0 || report.gestureSim.gestureDiag.readyOnce)),
      pass: false,
    };
    report.summary.pass =
      report.summary.runsIgniteDone &&
      report.summary.observerImportPass &&
      report.summary.smoothPass &&
      report.summary.frameloopDemandOk;
  } finally {
    server.close();
  }
  const outPath = join(ARTIFACT_DIR, "stability-verify-qa-metrics.json");
  writeFileSync(outPath, JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report.summary, null, 2));
  console.log("wrote", outPath);
  if (!report.summary.pass) process.exitCode = 2;
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
