/**
 * Sync HUD from gift-config; demote photo-upload chrome only.
 * Wish frames come from wish-frames.js → particle XP slots (gold frames).
 * Pinch (or press G) cycles framed wishes in the 3D scene.
 *
 * CRITICAL: Chromium 158 MutationObserver + identical textContent writes recurse
 * unboundedly and starve rAF. Sync must be idempotent, never observe own writes,
 * coalesce to one rAF, and disconnect once chrome is stable.
 */
import { gift } from '../gift-config.js';

function greetingText(name) {
  const n = (name || '').trim();
  return n ? `Happy birthday, ${n}` : 'Happy birthday';
}

function lovingLine() {
  const line = (gift.line || '').trim();
  return line || 'I made this little cake for you.';
}

/** Set text only when different — identical textContent still mutates the DOM in Chromium. */
function setTextIfChanged(el, next) {
  if (!el) return false;
  if ((el.textContent || '') === next) return false;
  el.textContent = next;
  return true;
}

function applyParticleHud() {
  const root = document.getElementById('root');
  if (!root) return false;
  const h1 = root.querySelector('h1');
  if (!h1) return false;
  setTextIfChanged(h1, greetingText(gift.name));

  const sub = h1.parentElement?.querySelector('p');
  if (sub) setTextIfChanged(sub, lovingLine());

  const eyebrow = h1.parentElement?.querySelector('span');
  if (eyebrow) setTextIfChanged(eyebrow, 'For you');
  return true;
}


/** Hide only the dark gesture/drag instruction panel if it ever reappears. Keep camera/settings buttons. */
function demoteInstructionPanel() {
  const root = document.getElementById('root');
  if (!root) return;
  root.querySelectorAll('div').forEach((el) => {
    if (el.dataset.giftHide === '1') return;
    const t = (el.textContent || '').replace(/\s+/g, ' ').trim();
    if (
      /Tap the camera button to enable gestures/i.test(t) &&
      /Open palm/i.test(t) &&
      /Closed fist/i.test(t) &&
      el.querySelector('button') == null &&
      el.clientWidth > 0 &&
      el.clientWidth < 280
    ) {
      el.dataset.giftHide = '1';
    }
  });
  // Ensure gesture camera control stays available
  root.querySelectorAll('button[title*="Gesture control"], button[title*="camera"]').forEach((btn) => {
    btn.hidden = false;
    btn.style.display = '';
    btn.removeAttribute('data-gift-hide');
    if (!btn.getAttribute('aria-label')) btn.setAttribute('aria-label', 'Enable gesture camera');
  });
}

function demotePhotoGallery() {
  document.body.classList.add('hide-photo-gallery');
  const root = document.getElementById('root');
  if (!root) return;

  root.querySelectorAll('button').forEach((btn) => {
    if (btn.dataset.giftHide === '1') return;
    const t = (btn.textContent || '').trim();
    if (/^(cake photos|birthday wishes|wish frames)$/i.test(t) || /add photos|upload/i.test(t)) {
      btn.dataset.giftHide = '1';
    }
  });

  root.querySelectorAll('.absolute').forEach((panel) => {
    if (panel.dataset.giftHide === '1') return;
    const t = (panel.textContent || '').replace(/\s+/g, ' ').trim();
    if (
      /wish frames|cake photos/i.test(t) &&
      /Supports JPG|Add |photos stay|hover to delete|\d+\s+photos?/i.test(t) &&
      panel.clientWidth > 0 &&
      panel.clientWidth < 420
    ) {
      panel.dataset.giftHide = '1';
    }
  });
}

/** Press G to cycle the next gold wish frame (same as pinch). */
function wireWishFrameHotkey() {
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (e.key === 'g' || e.key === 'G') {
      window.__forceWishPinch = true;
      window.__holdWishPinch = true;
      setTimeout(() => {
        window.__holdWishPinch = false;
      }, 900);
    }
  });
}

let syncing = false;
let pendingChrome = false;
let chromeRaf = 0;
let moActive = null;
let moIdleTicks = 0;
let moStableHits = 0;

function syncChrome() {
  if (syncing) return false;
  syncing = true;
  let hudOk = false;
  try {
    // Disconnect before writing so our own DOM patches never re-enter the observer.
    if (moActive) moActive.disconnect();
    hudOk = applyParticleHud();
    demotePhotoGallery();
    demoteInstructionPanel();
  } finally {
    syncing = false;
    if (moActive) {
      const root = document.getElementById('root');
      if (root) moActive.observe(root, { childList: true, subtree: true, characterData: true });
    }
  }
  return hudOk;
}

/** Coalesce bursty React commits into one sync per frame. */
function scheduleChromeSync() {
  if (pendingChrome) return;
  pendingChrome = true;
  if (chromeRaf) return;
  chromeRaf = requestAnimationFrame(() => {
    chromeRaf = 0;
    pendingChrome = false;
    const ok = syncChrome();
    if (ok) moStableHits += 1;
    else moStableHits = 0;
    // Two quiet successful frames ⇒ chrome is settled; stop watching.
    if (moStableHits >= 2 && moIdleTicks >= 1) {
      stopChromeObserver('stable');
    }
  });
}

function stopChromeObserver(reason) {
  if (moActive) {
    moActive.disconnect();
    moActive = null;
  }
  if (chromeRaf) {
    cancelAnimationFrame(chromeRaf);
    chromeRaf = 0;
  }
  pendingChrome = false;
  try {
    window.__wishLayerObserverStop = reason || 'done';
  } catch (_) {}
}

document.title = greetingText(gift.name);
wireWishFrameHotkey();

// Expose a tiny probe for Chromium regression (does not change visuals).
window.__wishLayerForceSync = () => syncChrome();
window.__wishLayerStopObserver = stopChromeObserver;

// Short boot sync only — no permanent 1.5s document scan / 80-frame HUD loop.
let hudTries = 0;
(function syncHud() {
  const ok = syncChrome();
  if (ok || hudTries++ > 48) {
    const root = document.getElementById('root');
    if (!root || typeof MutationObserver === 'undefined') return;
    moIdleTicks = 0;
    moStableHits = ok ? 1 : 0;
    moActive = new MutationObserver(() => {
      if (syncing) return;
      moIdleTicks = 0;
      moStableHits = 0;
      scheduleChromeSync();
    });
    moActive.observe(root, { childList: true, subtree: true, characterData: true });
    const tick = window.setInterval(() => {
      moIdleTicks += 1;
      if (!moActive) {
        clearInterval(tick);
        return;
      }
      // Idle ~2s with HUD present, or tab hidden, or hard cap ~6s — then disconnect.
      if ((moIdleTicks >= 2 && moStableHits >= 1) || moIdleTicks > 6 || document.hidden) {
        stopChromeObserver(document.hidden ? 'hidden' : 'idle');
        clearInterval(tick);
      }
    }, 1000);
    return;
  }
  requestAnimationFrame(syncHud);
})();
