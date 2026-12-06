/**
 * Side-by-side galaxy→candle restore compare: v10 (eb5cdbd) vs current branch.
 * Records WebM via CDP screencast + phase timing / handoff reason / SFX mode.
 */
import { spawn } from "node:child_process";
import {
  writeFileSync,
  mkdirSync,
  existsSync,
  rmSync,
  createWriteStream,
  readFileSync,
} from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createConnection, createServer as createNetServer } from "node:net";
import { execFileSync } from "node:child_process";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const OUT =
  process.env.GALAXY_RESTORE_OUT ||
  "/cursor/stores/bc-c697d6e4-bfaf-4415-93cd-4f0fb90e89cb/media";
const CHROME =
  process.env.CHROME_PATH ||
  ["/usr/local/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/google-chrome"].find(
    (p) => existsSync(p)
  );

const CURRENT_URL = process.env.CURRENT_URL || "http://127.0.0.1:8765/";
const V10_URL = process.env.V10_URL || "http://127.0.0.1:8766/";

mkdirSync(OUT, { recursive: true });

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
  next(timeoutMs = 180000) {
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

async function withChrome(label, fn) {
  const port = await freePort();
  const userData = join(ROOT, `.chrome-galaxy-${label}`);
  rmSync(userData, { recursive: true, force: true });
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
    "--autoplay-policy=no-user-gesture-required",
    `--user-data-dir=${userData}`,
    "about:blank",
  ];
  const child = spawn(CHROME, args, { stdio: ["ignore", "pipe", "pipe"] });
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(`http://127.0.0.1:${port}/json/version`)).ok) break;
    } catch (_) {}
    await new Promise((r) => setTimeout(r, 100));
  }
  try {
    return await fn(port);
  } finally {
    try {
      child.kill("SIGKILL");
    } catch (_) {}
    try {
      rmSync(userData, { recursive: true, force: true });
    } catch (_) {
      spawn("rm", ["-rf", userData], { stdio: "ignore" });
    }
  }
}

async function cdpSession(port) {
  const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const page = list.find((t) => t.type === "page") || list[0];
  const ws = new Ws(page.webSocketDebuggerUrl);
  await ws.connect();
  let id = 1;
  const pending = new Map();
  const onEvent = new Map();
  (async () => {
    while (true) {
      let raw;
      try {
        raw = await ws.next();
      } catch {
        break;
      }
      const msg = JSON.parse(raw);
      if (msg.id && pending.has(msg.id)) {
        const { resolve, reject } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) reject(new Error(JSON.stringify(msg.error)));
        else resolve(msg.result);
      } else if (msg.method) {
        const fns = onEvent.get(msg.method) || [];
        for (const fn of fns) fn(msg.params || {});
      }
    }
  })();
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const mid = id++;
      pending.set(mid, { resolve, reject });
      ws.send({ id: mid, method, params });
    });
  const on = (method, fn) => {
    if (!onEvent.has(method)) onEvent.set(method, []);
    onEvent.get(method).push(fn);
  };
  return { send, on, close: () => ws.close() };
}

async function captureRun({ label, url, outPrefix }) {
  return withChrome(label, async (port) => {
    const { send, on, close } = await cdpSession(port);
    await send("Page.enable");
    await send("Runtime.enable");
    await send("Emulation.setDeviceMetricsOverride", {
      width: 960,
      height: 720,
      deviceScaleFactor: 1,
      mobile: false,
    });

    const framesDir = join(OUT, `${outPrefix}-frames`);
    rmSync(framesDir, { recursive: true, force: true });
    mkdirSync(framesDir, { recursive: true });
    let frameIdx = 0;
    const frameTimes = [];
    on("Page.screencastFrame", async (params) => {
      const i = frameIdx++;
      const file = join(framesDir, `f-${String(i).padStart(5, "0")}.jpg`);
      writeFileSync(file, Buffer.from(params.data, "base64"));
      frameTimes.push(Date.now());
      try {
        await send("Page.screencastFrameAck", { sessionId: params.sessionId });
      } catch (_) {}
    });

    await send("Page.navigate", { url });
    await send("Page.loadEventFired").catch(() => {});
    await new Promise((r) => setTimeout(r, 400));

    // Gesture unlock (also useful if autoplay policy ignored).
    await send("Input.dispatchMouseEvent", {
      type: "mousePressed",
      x: 480,
      y: 360,
      button: "left",
      clickCount: 1,
    });
    await send("Input.dispatchMouseEvent", {
      type: "mouseReleased",
      x: 480,
      y: 360,
      button: "left",
      clickCount: 1,
    });

    await send("Page.startScreencast", {
      format: "jpeg",
      quality: 55,
      maxWidth: 960,
      maxHeight: 720,
      everyNthFrame: 2,
    });

    const t0 = Date.now();
    const marks = {};
    let lastPhase = null;
    let done = null;
    const deadline = t0 + 90000;

    while (Date.now() < deadline) {
      const evalRes = await send("Runtime.evaluate", {
        expression: `(() => {
          const p = window.__introPhase;
          const phase = (p && typeof p === 'object' && p.phase) ? p.phase : (typeof p === 'string' ? p : null);
          return {
            phase,
            reason: window.__introHandoffReason || null,
            sfx: window.__sfxMode || null,
            cakeReady: window.__cakeReadySource || null,
            frameloop: window.__cakeFrameloop || null,
            spiralU: (p && typeof p === 'object') ? p.spiralU : null,
            tip: (p && typeof p === 'object' && p.tip) ? p.tip : null
          };
        })()`,
        returnByValue: true,
      });
      const st = (evalRes && evalRes.result && evalRes.result.value) || {};
      if (st.phase && st.phase !== lastPhase) {
        marks[st.phase] = Date.now() - t0;
        lastPhase = st.phase;
        console.log(label, "phase→", st.phase, marks[st.phase], "sfx", st.sfx);
      }
      if (st.reason && !done) {
        done = { ...st, elapsedMs: Date.now() - t0, marks };
        console.log(label, "handoff", st.reason, done.elapsedMs);
        if (st.reason === "ignite-done") {
          // Keep a couple seconds after ignite for cake reveal in the video.
          await new Promise((r) => setTimeout(r, 2500));
          break;
        }
        break;
      }
      await new Promise((r) => setTimeout(r, 200));
    }

    if (!done) {
      done = {
        reason: "timeout",
        elapsedMs: Date.now() - t0,
        marks,
        phase: lastPhase,
      };
    }

    await send("Page.stopScreencast").catch(() => {});
    // Final still
    const shot = await send("Page.captureScreenshot", { format: "png" });
    const stillPath = join(OUT, `${outPrefix}-final.png`);
    writeFileSync(stillPath, Buffer.from(shot.data, "base64"));

    close();

    const webm = join(OUT, `${outPrefix}.webm`);
    const mp4 = join(OUT, `${outPrefix}.mp4`);
    try {
      execFileSync(
        "ffmpeg",
        [
          "-y",
          "-framerate",
          "12",
          "-i",
          join(framesDir, "f-%05d.jpg"),
          "-c:v",
          "libvpx-vp9",
          "-b:v",
          "1M",
          "-an",
          webm,
        ],
        { stdio: "ignore" }
      );
      execFileSync(
        "ffmpeg",
        ["-y", "-i", webm, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-an", mp4],
        { stdio: "ignore" }
      );
    } catch (e) {
      done.ffmpegError = String(e && e.message ? e.message : e);
    }

    done.label = label;
    done.url = url;
    done.still = stillPath;
    done.webm = existsSync(webm) ? webm : null;
    done.mp4 = existsSync(mp4) ? mp4 : null;
    done.frameCount = frameIdx;
    return done;
  });
}

function labelVideo(src, label, dest) {
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-i",
      src,
      "-vf",
      `drawtext=text='${label}':fontcolor=white:fontsize=28:box=1:boxcolor=black@0.55:boxborderw=8:x=24:y=24`,
      "-c:v",
      "libx264",
      "-pix_fmt",
      "yuv420p",
      "-an",
      dest,
    ],
    { stdio: "ignore" }
  );
}

async function main() {
  console.log("capturing current…", CURRENT_URL);
  const current = await captureRun({
    label: "current",
    url: CURRENT_URL,
    outPrefix: "galaxy-restore-current",
  });
  console.log("current", JSON.stringify(current, null, 2));

  console.log("capturing v10…", V10_URL);
  const v10 = await captureRun({
    label: "v10",
    url: V10_URL,
    outPrefix: "galaxy-restore-v10",
  });
  console.log("v10", JSON.stringify(v10, null, 2));

  let sideBySide = null;
  if (current.mp4 && v10.mp4) {
    const curL = join(OUT, "galaxy-restore-current-labeled.mp4");
    const v10L = join(OUT, "galaxy-restore-v10-labeled.mp4");
    labelVideo(current.mp4, "CURRENT restore", curL);
    labelVideo(v10.mp4, "v10 eb5cdbd", v10L);
    sideBySide = join(OUT, "galaxy-restore-side-by-side.mp4");
    execFileSync(
      "ffmpeg",
      [
        "-y",
        "-i",
        v10L,
        "-i",
        curL,
        "-filter_complex",
        "[0:v]scale=640:480,setsar=1[left];[1:v]scale=640:480,setsar=1[right];[left][right]hstack=inputs=2",
        "-c:v",
        "libx264",
        "-pix_fmt",
        "yuv420p",
        "-an",
        sideBySide,
      ],
      { stdio: "ignore" }
    );
  }

  const report = {
    capturedAt: new Date().toISOString(),
    current,
    v10,
    sideBySide: sideBySide && existsSync(sideBySide) ? sideBySide : null,
    galaxyMarkDeltaMs:
      current.marks && v10.marks && current.marks.galaxy != null && v10.marks.galaxy != null
        ? current.marks.galaxy - v10.marks.galaxy
        : null,
    settleMarkDeltaMs:
      current.marks && v10.marks && current.marks.settle != null && v10.marks.settle != null
        ? current.marks.settle - v10.marks.settle
        : null,
    igniteMarkDeltaMs:
      current.marks && v10.marks && current.marks.ignite != null && v10.marks.ignite != null
        ? current.marks.ignite - v10.marks.ignite
        : null,
  };
  writeFileSync(join(OUT, "galaxy-restore-metrics.json"), JSON.stringify(report, null, 2));
  console.log("wrote", join(OUT, "galaxy-restore-metrics.json"));
  console.log("sideBySide", report.sideBySide);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
