/**
 * Sync HUD from gift-config; demote photo-upload chrome only.
 * Wish frames come from wish-frames.js → particle XP slots (gold frames).
 * Pinch (or press G) cycles framed wishes in the 3D scene.
 * Mobile: safe-area HUD polish + fade chrome while a wish is focused.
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

function applyParticleHud() {
  const root = document.getElementById('root');
  if (!root) return false;
  const h1 = root.querySelector('h1');
  if (!h1) return false;
  h1.textContent = greetingText(gift.name);
  h1.classList.add('bc-greeting-title');

  const sub = h1.parentElement?.querySelector('p');
  if (sub) sub.textContent = lovingLine();

  const eyebrow = h1.parentElement?.querySelector('span');
  if (eyebrow) eyebrow.textContent = 'For you';

  const hud = document.getElementById('bc-hud') || root.querySelector('.bc-hud');
  if (hud) hud.classList.add('bc-hud');

  // Stable slot for gesture / mode status text so lines don't reflow when it appears.
  root.querySelectorAll('button, div').forEach((el) => {
    const t = (el.textContent || '').replace(/\s+/g, ' ').trim();
    if (/Gesture feed|Gesture engine|Hide feed/i.test(t) && el.tagName === 'BUTTON') {
      el.classList.add('bc-gesture-status');
    }
  });
  return true;
}

/** Mirror 3D focus flag onto body for CSS chrome fade (desktop + mobile). */
function syncWishFocusChrome() {
  const on = window.__wishFocused === true;
  document.body.classList.toggle('bc-wish-focused', on);
}

/** Keep layout in sync with iOS dynamic toolbars / orientation. */
function bindViewportGuards() {
  const ping = () => {
    document.documentElement.style.setProperty(
      '--bc-vvh',
      `${(window.visualViewport && window.visualViewport.height) || window.innerHeight}px`
    );
    document.documentElement.style.setProperty(
      '--bc-vvw',
      `${(window.visualViewport && window.visualViewport.width) || window.innerWidth}px`
    );
  };
  ping();
  window.addEventListener('resize', ping);
  window.addEventListener('orientationchange', ping);
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', ping);
    window.visualViewport.addEventListener('scroll', ping);
  }
}


/** Hide only the dark gesture/drag instruction panel if it ever reappears. Keep camera/settings buttons. */
function demoteInstructionPanel() {
  const root = document.getElementById('root');
  if (!root) return;
  root.querySelectorAll('div').forEach((el) => {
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
    const t = (btn.textContent || '').trim();
    if (/^(cake photos|birthday wishes|wish frames)$/i.test(t) || /add photos|upload/i.test(t)) {
      btn.dataset.giftHide = '1';
    }
  });

  root.querySelectorAll('.absolute').forEach((panel) => {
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
      // Must clear any prior hold so the animator can release (h.current === -1)
      // before this pulse selects the next frame — otherwise __forceWishPinch
      // stays true forever and the focused wish never releases/cycles.
      window.__holdWishPinch = false;
      window.__forceWishPinch = false;
      window.setTimeout(() => {
        window.__forceWishPinch = true;
        window.__holdWishPinch = true;
        window.setTimeout(() => {
          window.__holdWishPinch = false;
          window.__forceWishPinch = false;
        }, 900);
      }, 32);
    }
  });
}

document.title = greetingText(gift.name);
wireWishFrameHotkey();
bindViewportGuards();

let hudTries = 0;
(function syncHud() {
  applyParticleHud();
  demotePhotoGallery();
  demoteInstructionPanel();
  syncWishFocusChrome();
  if (hudTries++ > 80) return;
  requestAnimationFrame(syncHud);
})();
setInterval(() => {
  applyParticleHud();
  demotePhotoGallery();
  demoteInstructionPanel();
  syncWishFocusChrome();
}, 1500);
(function focusChromeLoop() {
  syncWishFocusChrome();
  requestAnimationFrame(focusChromeLoop);
})();
