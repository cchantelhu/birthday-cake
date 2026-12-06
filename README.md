# Birthday Cake

A quiet little birthday gift you open in the browser: fireworks, a heart of light, a galaxy that settles into cake, then a sparkly particle cake you can play with.

**Live:** [https://cchantelhu.github.io/birthday-cake/](https://cchantelhu.github.io/birthday-cake/)

## The experience

The page starts on its own — no “begin” button.

1. **Fireworks** — A short night-sky opening. Soft whistle and boom; one bright lead spark stays after the last burst.
2. **Heart + guitar** — Four short lines appear while the lead star traces a heart around them. Acoustic guitar music cues with the heart (the first audible note aligns with that moment) and keeps playing through the rest of the gift.
3. **Galaxy → candle** — The heart dissolves into a champagne-gold spiral galaxy. Stars spiral inward to the candle tip, ignite it, then the cake lights up tier by tier.
4. **The cake** — An interactive particle cake on a dark stage: warm gold sparkles, a center sparkler, floating ribbons and balloons, and gold wish frames around the tiers.

After the cake is lit, the greeting and controls fade in. Drag or touch to orbit the view. There is no on-screen gesture tutorial; the camera button stays available when you want it.

## Camera gestures (optional)

Tap the camera button (top right) and allow access if you want hand control:

| Gesture | What it does |
|---------|----------------|
| **Open palm** | Particles bloom and brighten |
| **Closed fist** | Particles gather back into the cake shape |
| **Pinch** | Brings the next gold wish frame forward, large and centered |

Without a camera, press **G** to cycle wish frames the same way. You can also switch between **Birthday Cake** (layered cake) and **Confetti Drift** (full-screen sparkle drift), including by clicking the cake to expand.

## Wish frames

Eight gold frames float by the cake. Each holds a short birthday wish (not a photo gallery UI). Pinch or **G** cycles them one by one; the focused frame pops up large in the center of the view, then floats back out when you release.

## Music

An acoustic-guitar *Happy Birthday* track plays through the gift. It starts at the heart cue and continues into the cake scene. On some browsers you may need one click or tap first so audio can unlock; after that, playback continues on its own.

## Personalize

Edit **`gift-config.js`** at the repo root, then refresh (or push, if you use GitHub Pages):

| Field | Use |
|--------|-----|
| `name` | Recipient name. Leave blank for a plain “Happy birthday” |
| `line` | Short line under the greeting |
| `wishes` | Eight short lines for the gold frames |

## Privacy

- Camera and hand tracking stay in the browser; the feed is not uploaded.
- Any photos kept in the page’s local storage stay on that device and browser profile only.
- Clearing this site’s data in the browser removes locally saved photos. Nothing syncs across devices by itself.

## Run it yourself

Static files suitable for GitHub Pages (or any static host). Open `index.html` locally, or deploy the repo root.

Optional lite view: append `?lite=1` to the URL for a lighter mobile path.
