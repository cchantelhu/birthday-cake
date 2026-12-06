/**
 * Urgent stability QA — Chromium headless via CDP.
 * 1) Wish-layer MutationObserver regression (identical text must not unbounded-loop)
 * 2) Cold/warm intro runs: require __introHandoffReason === "ignite-done"
 */
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  existsSync,
  rmSync,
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

function startServer() {
  return new Promise((resolve) => {
    const server = createServer((req, res) => {
      try {
        let url = decodeURIComponent((req.url || "/").split("?")[0]);
        if (url === "/") url = "/index.html";
        if (url === "/__mo.html") {
          res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
          res.end(MO_PAGE);
          return;
        }
        const path = join(ROOT, url.replace(/^\//, ""));
        if (!path.startsWith(ROOT)) {
          res.writeHead(403);
          res.end("forbidden");
          return;
        }
        const body = readFileSync(path);
        res.writeHead(200, {
          "Content-Type": MIME[extname(path)] || "application/octet-stream",
          "Cache-Control": "no-store",
        });
        res.end(body);
      } catch {
        res.writeHead(404);
        res.end("missing");
      }
    });
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      resolve({ server, base: `http://127.0.0.1:${port}` });
    });
  });
}

const MO_PAGE = `<!doctype html><meta charset=utf-8>
<title>mo-pending</title>
<body><div id="root"><div><span>x</span><h1>old</h1><p>old</p></div></div>
<script type="module">
function greetingText(name){const n=(name||"").trim();return n?\`Happy birthday, \${n}\`:"Happy birthday";}
function lovingLine(){return "I made this little cake for you.";}
function setTextIfChanged(el, next){if(!el)return false;if((el.textContent||"")===next)return false;el.textContent=next;return true;}
function applyParticleHud(){
  const root=document.getElementById("root"); if(!root)return false;
  const h1=root.querySelector("h1"); if(!h1)return false;
  setTextIfChanged(h1, greetingText("Alex"));
  const sub=h1.parentElement?.querySelector("p"); if(sub) setTextIfChanged(sub, lovingLine());
  const eyebrow=h1.parentElement?.querySelector("span"); if(eyebrow) setTextIfChanged(eyebrow, "For you");
  return true;
}
let syncing=false, callbacks=0, maxDepth=0, depth=0, writes=0;
function syncChrome(){
  if(syncing) return false;
  syncing=true;
  try{
    if(window.__mo) window.__mo.disconnect();
    const before=document.getElementById("root").innerHTML;
    applyParticleHud();
    if(document.getElementById("root").innerHTML!==before) writes++;
  } finally {
    syncing=false;
    if(window.__mo) window.__mo.observe(document.getElementById("root"),{childList:true,subtree:true,characterData:true});
  }
  return true;
}
const root=document.getElementById("root");
window.__mo=new MutationObserver(()=>{
  callbacks++;
  depth++;
  if(depth>maxDepth) maxDepth=depth;
  if(callbacks>500){ document.title=JSON.stringify({fail:true,callbacks,maxDepth,writes,reason:"unbounded"}); return; }
  if(!syncing) syncChrome();
  depth--;
});
window.__mo.observe(root,{childList:true,subtree:true,characterData:true});
syncChrome(); // early mount
setTimeout(()=>{
  root.innerHTML='<div><span>x</span><h1>temp</h1><p>temp</p></div>'; // delayed remount
  for(let i=0;i<80;i++) syncChrome();
  setTimeout(()=>{
    document.title=JSON.stringify({fail:callbacks>120||maxDepth>8,callbacks,maxDepth,writes,greeting:root.querySelector("h1")?.textContent});
  },40);
},20);
</script>`;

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

/** Minimal WebSocket client for Chrome CDP (text frames only). */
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
          const head = this.buf.slice(0, idx).toString();
          if (!/101/.test(head)) {
            reject(new Error("WS upgrade failed: " + head.slice(0, 200)));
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
      } else if (opcode === 8) {
        this.socket.end();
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
  next(timeoutMs = 60000) {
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

async function withChrome(fn) {
  const port = await freePort();
  const userData = join(ROOT, `.chrome-cdp-${port}`);
  mkdirSync(userData, { recursive: true });
  const child = spawn(
    CHROME,
    [
      `--remote-debugging-port=${port}`,
      "--headless=new",
      "--disable-gpu",
      "--no-sandbox",
      "--disable-dev-shm-usage",
      "--autoplay-policy=no-user-gesture-required",
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--enable-webgl",
      `--user-data-dir=${userData}`,
      "about:blank",
    ],
    { stdio: ["ignore", "pipe", "pipe"] }
  );
  let stderr = "";
  child.stderr.on("data", (d) => {
    stderr += d.toString();
  });
  // Wait until /json/version answers
  let version = null;
  for (let i = 0; i < 50; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (res.ok) {
        version = await res.json();
        break;
      }
    } catch (_) {}
    await new Promise((r) => setTimeout(r, 100));
  }
  if (!version) {
    child.kill("SIGKILL");
    throw new Error("Chrome CDP not ready: " + stderr.slice(-500));
  }
  try {
    return await fn({ port, version, stderr: () => stderr });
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
  if (!tab) {
    await fetch(`http://127.0.0.1:${port}/json/new?about:blank`);
    const tabs2 = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    tab = tabs2.find((t) => t.type === "page");
  }
  const ws = new Ws(tab.webSocketDebuggerUrl);
  await ws.connect();
  let id = 0;
  const pending = new Map();
  const pump = async () => {
    while (true) {
      const raw = await ws.next(120000);
      const msg = JSON.parse(raw);
      if (msg.id && pending.has(msg.id)) {
        const { resolve, reject } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) reject(new Error(JSON.stringify(msg.error)));
        else resolve(msg.result);
      }
    }
  };
  pump().catch(() => {});
  const send = (method, params = {}) => {
    const mid = ++id;
    const p = new Promise((resolve, reject) => pending.set(mid, { resolve, reject }));
    ws.send({ id: mid, method, params });
    return p;
  };
  return {
    send,
    close: () => ws.close(),
  };
}

async function evalExpr(session, expression, awaitPromise = false) {
  const r = await session.send("Runtime.evaluate", {
    expression,
    returnByValue: true,
    awaitPromise,
  });
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails));
  return r.result?.value;
}

async function observerRegression(base) {
  return withChrome(async ({ port, version }) => {
    const session = await cdpSession(port);
    await session.send("Page.enable");
    await session.send("Runtime.enable");
    await session.send("Page.navigate", { url: `${base}/__mo.html` });
    let result = null;
    for (let i = 0; i < 40; i++) {
      await new Promise((r) => setTimeout(r, 50));
      const title = await evalExpr(session, "document.title");
      if (title && title !== "mo-pending" && title.startsWith("{")) {
        result = JSON.parse(title);
        break;
      }
    }
    session.close();
    return { ...result, browser: version.Browser };
  });
}

async function introRuns(base, count, kind) {
  return withChrome(async ({ port, version }) => {
    const session = await cdpSession(port);
    await session.send("Page.enable");
    await session.send("Runtime.enable");
    const runs = [];
    for (let i = 1; i <= count; i++) {
      const label = `${kind}-${i}`;
      await session.send("Page.navigate", { url: `${base}/index.html?qa=${label}&t=${Date.now()}` });
      // Give fireworks a synthetic pointer so audio unlock paths can run.
      await new Promise((r) => setTimeout(r, 800));
      await session.send("Input.dispatchMouseEvent", {
        type: "mousePressed",
        x: 200,
        y: 200,
        button: "left",
        clickCount: 1,
      });
      await session.send("Input.dispatchMouseEvent", {
        type: "mouseReleased",
        x: 200,
        y: 200,
        button: "left",
        clickCount: 1,
      });

      const deadline = Date.now() + 110000;
      let snapshot = { label, reason: null };
      while (Date.now() < deadline) {
        snapshot = await evalExpr(
          session,
          `(() => {
            const phase = window.__introPhase ? window.__introPhase.phase : null;
            return {
              label: ${JSON.stringify(label)},
              reason: window.__introHandoffReason || null,
              phase,
              cakeReady: !!(window.__introPhase && window.__introPhase.cakeReady),
              music: window.__birthdayMusicState || null,
              musicCued: !!window.__birthdayMusicCued,
              cakeLoop: window.__cakeFrameloop || null,
              cakeRestore: window.__cakeFrameloopRestore || null,
              wishStop: window.__wishLayerObserverStop || null,
              introDone: !!window.__BIRTHDAY_INTRO_DONE,
              gesturePreload: !!window.__birthdayGesturePreloadStarted,
              hands: typeof window.Hands,
            };
          })()`
        );
        if (snapshot && snapshot.reason) break;
        await new Promise((r) => setTimeout(r, 500));
      }
      runs.push(snapshot);
      console.error(label, snapshot.reason || snapshot.phase || snapshot);
    }
    session.close();
    return { browser: version.Browser, runs };
  });
}

async function screenshot(base, outFile) {
  return withChrome(async ({ port }) => {
    const session = await cdpSession(port);
    await session.send("Page.enable");
    await session.send("Runtime.enable");
    await session.send("Page.navigate", { url: `${base}/index.html?shot=1` });
    await new Promise((r) => setTimeout(r, 3500));
    await session.send("Input.dispatchMouseEvent", {
      type: "mousePressed",
      x: 220,
      y: 220,
      button: "left",
      clickCount: 1,
    });
    await session.send("Input.dispatchMouseEvent", {
      type: "mouseReleased",
      x: 220,
      y: 220,
      button: "left",
      clickCount: 1,
    });
    await new Promise((r) => setTimeout(r, 9000));
    const shot = await session.send("Page.captureScreenshot", { format: "png" });
    writeFileSync(outFile, Buffer.from(shot.data, "base64"));
    // Later galaxy-ish frame
    await new Promise((r) => setTimeout(r, 18000));
    const shot2 = await session.send("Page.captureScreenshot", { format: "png" });
    const out2 = outFile.replace(/\.png$/, "-later.png");
    writeFileSync(out2, Buffer.from(shot2.data, "base64"));
    session.close();
    return { outFile, out2 };
  });
}

async function main() {
  if (!CHROME) throw new Error("Chrome not found");
  mkdirSync(ARTIFACT_DIR, { recursive: true });
  const { server, base } = await startServer();
  const report = {
    chrome: CHROME,
    base,
    startedAt: new Date().toISOString(),
    observer: null,
    cold: [],
    warm: [],
    screenshots: [],
    summary: {},
  };
  try {
    report.observer = await observerRegression(base);
    console.error("observer", report.observer);

    const cold = await introRuns(base, 5, "cold");
    report.cold = cold.runs;
    report.chromeVersion = cold.browser;

    const warm = await introRuns(base, 5, "warm");
    report.warm = warm.runs;

    try {
      const shots = await screenshot(
        base,
        join(ARTIFACT_DIR, "stability-fix-desktop-opening.png")
      );
      report.screenshots.push(shots.outFile, shots.out2);
    } catch (e) {
      report.screenshotError = String(e && e.message ? e.message : e);
    }

    const all = [...report.cold, ...report.warm];
    const igniteDone = all.filter((r) => r.reason === "ignite-done").length;
    const watchdog = all.filter((r) => String(r.reason || "").includes("watchdog")).length;
    const other = all.filter((r) => r.reason && r.reason !== "ignite-done").length;
    report.summary = {
      runs: all.length,
      igniteDone,
      watchdog,
      otherHandoff: other,
      observerPass: !!(report.observer && report.observer.fail === false),
      observerCallbacks: report.observer && report.observer.callbacks,
      pass:
        !!(report.observer && report.observer.fail === false) &&
        igniteDone === all.length &&
        watchdog === 0,
    };
  } finally {
    server.close();
  }
  const outPath = join(ARTIFACT_DIR, "stability-fix-qa-metrics.json");
  writeFileSync(outPath, JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report.summary, null, 2));
  console.log("wrote", outPath);
  if (!report.summary.pass) process.exitCode = 2;
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
