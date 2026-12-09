# Voice Button Prompt Spec — "Hop + Sparkles" (Little Story Lab, iPad)

Implement an idle prompt that invites the child to tap the **green Voice (mic) button** on the **"1. What if"** screen (Story Path at the top, mic button in the center, "Press to Speak" label below, → button to the right).
Reference: `H8-hop-sparkles.mp4` (60 fps, 3 loops, no sound).

**Why this motion:** about every 3 s the mic button does one small, happy hop. At the top of the hop, three tiny stars pop off its rim. The hop says "I'm here, tap me". The stars match the stars around the active Story Path node ("The beginning"), so the screen speaks one visual language. Most of each loop is rest, so it never nags or blocks the child.

All values are **final at 1× speed**. Don't stretch them.

---

## Layers (frame 1180 × 820 pt, top-left origin)

| Layer | Position / size | Notes |
|---|---|---|
| Button Area (instance) | x 470.5, y 488 · 251×251 | Container only |
| **Voice button** | center **(596, 613.5)** · Ø **163.1** (x 514.4, y 531.9) | Green watercolor circle + mic icon. Shadow `0 3.1px 15.7px rgba(0,0,0,.25)`. **Animate as one unit**, `transform-origin: 50% 50%` |
| Mic icon | centered in the button · 62.7×62.7 | Stays inside the button (no separate motion in this variant) |
| Sparkles ×3 | see §3 | New layer **above** the button |
| → button, "Press to Speak", keyboard toggle, Story Path | unchanged | **Do not animate**. Keep the → button static so "speak" stays the main action |

**Touch target:** keep the button's hit area fixed at its resting frame. Animate only the visual transform (e.g. a child view or `transform` with no layout change), so a tap mid-hop never misses.

---

## Loop timeline (period **3000 ms**, repeats while idle)

| t (ms) | What happens |
|---|---|
| 0–62 | Crouch (anticipation) |
| 62–234 | Rise to the apex (−26 px) |
| 200–800 | Sparkles pop and fade (staggered by 40 ms) |
| 234–374 | Fall and land (squash) |
| 374–520 | Settle |
| 520–3000 | **Rest** (button still) |

---

## 1. Button hop (period 3000 ms, infinite while idle)
Each easing applies **from that keyframe to the next one**. The overall timing is linear.

| % of 3000 | t (ms) | transform | easing to next |
|---|---|---|---|
| 0% | 0 | `none` | linear |
| 2.07% | 62 | `scale(1.08, 0.90)` crouch | easeOut |
| 7.80% | 234 | `translateY(-26px) scale(0.96, 1.06)` apex | easeIn |
| 12.47% | 374 | `translateY(0) scale(1.07, 0.92)` land | soft |
| 14.90% | 447 | `scale(0.98, 1.03)` rebound | soft |
| 17.33% | 520 | `none` | — |
| 100% | 3000 | `none` (rest) | — |

Easings: easeOut `cubic-bezier(.22,1,.36,1)` · easeIn `cubic-bezier(.55,0,1,.45)` · soft `cubic-bezier(.25,.8,.25,1)`.

## 2. Sparkles — geometry
Three 5-point stars on a circle of radius **95.5 px** (button radius + 14) around the button **at its apex**, centered at (596, 587.5), which is 26 px above the rest center. Angles are measured clockwise from +x on screen, so negative means upward.

| # | Angle | Color | Size | Center (x, y) | Start delay |
|---|---|---|---|---|---|
| 1 | −60° (top-right) | `#F08A24` orange | 22 px | (643.8, 504.8) | 200 ms |
| 2 | −20° (right) | `#C8E04A` lime | 18 px | (685.7, 554.8) | 240 ms |
| 3 | −150° (top-left) | `#C8E04A` lime | 20 px | (513.3, 539.8) | 280 ms |

Star path (SVG, `viewBox="-10 -10 20 20"`):
```
M0-9 L2.6-2.8 9.4-2.8 4-1.1 6.2 7.6 0 3.1 -6.2 7.6 -4-1.1 -9.4-2.8 -2.6-2.8 Z
```

## 3. Sparkles — motion (each star, same 3000 ms period)
`transform-origin: center`. With `start` = the star's delay:

| t (ms) | opacity | transform | easing to next |
|---|---|---|---|
| 0 → start | 0 | `scale(0)` | — |
| start | 0 | `scale(0)` | easeOut |
| start + 200 | 1 | `scale(1.1) rotate(20deg)` | easeOut |
| start + 520 | 0 | `translate(dx, dy) scale(0) rotate(60deg)` | — |
| → 3000 | 0 | `scale(0)` | — |

`(dx, dy)` = 18 px outward along the star's angle:
- Star 1: (9.0, −15.6)
- Star 2: (16.9, −6.2)
- Star 3: (−15.6, −9.0)

---

## 4. When to play (behavior)
- **Start** after **3 s with no input** on this screen (no tap, no voice detected), and also after the AI narration or question audio finishes.
- **Stop** immediately when the button or anything else is touched, or when the mic hears the child. Snap the button back to rest. Sparkles may finish fading, but no new loop starts.
- **Restart** the 3 s idle timer after each interaction that leaves the child on this screen.
- **Don't** play while recording, while narration audio is playing, or while any overlay or bubble is on screen.
- Optional: if you want it calmer, show sparkles on every 2nd or 3rd hop only. Keep the hop every 3 s.

## 5. Reference implementation (CSS)

```css
.voice-btn { transform-origin: 50% 50%; }
.voice-btn.prompting { animation: voiceHop 3000ms linear infinite; }

@keyframes voiceHop {
  0%      { transform: none;                                   animation-timing-function: linear; }
  2.07%   { transform: scale(1.08, .90);                       animation-timing-function: cubic-bezier(.22,1,.36,1); }
  7.80%   { transform: translateY(-26px) scale(.96, 1.06);     animation-timing-function: cubic-bezier(.55,0,1,.45); }
  12.47%  { transform: translateY(0) scale(1.07, .92);         animation-timing-function: cubic-bezier(.25,.8,.25,1); }
  14.90%  { transform: scale(.98, 1.03);                       animation-timing-function: cubic-bezier(.25,.8,.25,1); }
  17.33%, 100% { transform: none; }
}

/* sparkles: absolutely positioned SVG stars, centered on the coordinates in §2 */
.spark { opacity: 0; transform: scale(0); }
.prompting ~ .spark-1 { animation: spark1 3000ms linear infinite; }
.prompting ~ .spark-2 { animation: spark2 3000ms linear infinite; }
.prompting ~ .spark-3 { animation: spark3 3000ms linear infinite; }

/* star 1: start 200ms → peak 400 → end 720  (6.67% / 13.33% / 24%) */
@keyframes spark1 {
  0%, 6.67% { opacity: 0; transform: scale(0); animation-timing-function: cubic-bezier(.22,1,.36,1); }
  13.33%    { opacity: 1; transform: scale(1.1) rotate(20deg); animation-timing-function: cubic-bezier(.22,1,.36,1); }
  24%, 100% { opacity: 0; transform: translate(9px,-15.6px) scale(0) rotate(60deg); }
}
/* star 2: start 240 → peak 440 → end 760  (8% / 14.67% / 25.33%) */
@keyframes spark2 {
  0%, 8%    { opacity: 0; transform: scale(0); animation-timing-function: cubic-bezier(.22,1,.36,1); }
  14.67%    { opacity: 1; transform: scale(1.1) rotate(20deg); animation-timing-function: cubic-bezier(.22,1,.36,1); }
  25.33%, 100% { opacity: 0; transform: translate(16.9px,-6.2px) scale(0) rotate(60deg); }
}
/* star 3: start 280 → peak 480 → end 800  (9.33% / 16% / 26.67%) */
@keyframes spark3 {
  0%, 9.33% { opacity: 0; transform: scale(0); animation-timing-function: cubic-bezier(.22,1,.36,1); }
  16%       { opacity: 1; transform: scale(1.1) rotate(20deg); animation-timing-function: cubic-bezier(.22,1,.36,1); }
  26.67%, 100% { opacity: 0; transform: translate(-15.6px,-9px) scale(0) rotate(60deg); }
}
```
Toggle the `prompting` class from the idle-timer logic in §4. For SwiftUI or other native code, use the same keyframes, for example a `keyframeAnimator` with the same times and curves.

---

## Accessibility / edge cases
- **Reduced motion:** no hop. Instead, every 3 s the three sparkles fade in and out in place (opacity only, 600 ms) and the button glows softly (lime `#B9DC3A` halo, opacity 0 → .4 → 0).
- **VoiceOver:** label the button "Press to speak". The animation must not repeat announcements.
- Stop the loop when the screen leaves or the app goes to the background, so no timers keep running.
- The sparkles must never overlap the → button. The right-most star (−20°) sits at x ≈ 686 + 9 px, and the → button starts at x 714.

## Acceptance
- Frame-match the reference video within about 1 frame at 60 fps for: crouch (62 ms), apex (234 ms), landing (374 ms), settled (520 ms), sparkle peaks (400 / 440 / 480 ms).
- One hop per loop, one small rebound, then a still rest of about 2.5 s.
- Three stars at the apex (orange top-right, lime right, lime top-left), all gone by 800 ms.
- A tap during any frame of the hop registers on the button.
