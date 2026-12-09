# Voice & Arrow Button Entrance Spec — "Rise from Bottom" (Little Story Lab, iPad)

Implement the entrance of the **green Voice (mic) button**, the **white → arrow button** and the **"Press to Speak" label** on the **"1. What if"** screen. This plays when the screen appears, or when the AI question has finished and the child's turn begins.
Reference: `E3-rise-from-bottom.mp4` (60 fps, no sound). The motion starts at 0.4 s in the video.

**Why this motion:** both buttons rise up from below the bottom edge and settle with one small bounce. The movement says "your turn — here are your tools". The Voice button leads and the arrow follows 140 ms later, so the child's eye lands on **speaking first**. The label comes in only after the buttons have settled.

All values are **final at 1× speed**. Total ≈ **0.94 s**.

---

## Layers (frame 1180 × 820 pt, top-left origin; rest positions)

| Layer | Rest position / size | Notes |
|---|---|---|
| **Voice button** | center **(596, 613.5)** · Ø **163.1** (x 514.4, y 531.9) | Green watercolor circle + mic icon. Shadow `0 3.1px 15.7px rgba(0,0,0,.25)`. Animate as one unit |
| **Arrow button** | center **(770.5, 619.5)** · Ø **112.9** (x 714, y 563) | White circle, arrow-right icon 56.5 pt. Shadow `0 2.35px 11.76px rgba(0,0,0,.25)` |
| **"Press to Speak" label** | x 468, y 726 · 247×36 (text box 466, 720 · 249×48) | Style unchanged from the design file |
| Story Path, keyboard toggle, crayon background | unchanged | **Do not animate** |

**Touch targets:** use the **rest** frames from the moment the entrance starts. A tap during the entrance must register and jump the entrance to its end state.

---

## Timeline (t = 0 when the entrance is triggered)

| t (ms) | Voice button | Arrow button | Label |
|---|---|---|---|
| 0 | starts rising from +300 px (off-screen) | — | hidden |
| 140 | | starts rising from +300 px | |
| 155 | fully opaque | | |
| 280 | | fully opaque | |
| 434 | **overshoot** −14 px | | |
| 532 | | **overshoot** −14 px | |
| 560 | | | starts fade-up |
| 620 | **settled** | | |
| 700 | | **settled** | |
| 940 | | | **settled** (entrance complete) |

---

## 1. Voice button (delay 0, duration **620 ms**)
Keyframe easing applies **per property** from that keyframe to the next keyframe that sets the same property.

| offset | t (ms) | transform | opacity | easing (to next) |
|---|---|---|---|---|
| 0.00 | 0 | `translateY(300px)` | 0 | easeOut `cubic-bezier(.22,1,.36,1)` |
| 0.25 | 155 | — | 1 | — |
| 0.70 | 434 | `translateY(-14px)` | — | soft `cubic-bezier(.25,.8,.25,1)` |
| 1.00 | 620 | `none` | 1 | — |

- **transform:** easeOut from +300 to −14 over 0–434 ms, then soft settle to 0 over 434–620 ms.
- **opacity:** 0 → 1 over 0–155 ms (easeOut), then holds at 1.
- The rest is pure translation (no scale), so the watercolor texture never distorts.

## 2. Arrow button (delay **140 ms**, duration **560 ms**)
Same keyframes and easings as the Voice button, scaled to 560 ms:

| offset | t (ms, absolute) | transform | opacity |
|---|---|---|---|
| 0.00 | 140 | `translateY(300px)` | 0 |
| 0.25 | 280 | — | 1 |
| 0.70 | 532 | `translateY(-14px)` | — |
| 1.00 | 700 | `none` | 1 |

## 3. "Press to Speak" label (delay **560 ms**, duration **380 ms**)
`opacity 0 → 1`, `translateY(10px) → 0`, easeOut `cubic-bezier(.22,1,.36,1)`. It ends at **940 ms**.

---

## 4. Reference implementation (Web Animations API)

```js
const easeOut = 'cubic-bezier(.22,1,.36,1)';
const soft    = 'cubic-bezier(.25,.8,.25,1)';

function riseIn(el, delay, duration) {
  return el.animate([
    { opacity: 0, transform: 'translateY(300px)', easing: easeOut },
    { opacity: 1, offset: 0.25, easing: easeOut },
    { transform: 'translateY(-14px)', offset: 0.70, easing: soft },
    { opacity: 1, transform: 'none' }
  ], { duration, delay, fill: 'both', easing: 'linear' });
}

function playEntrance({ voiceBtn, arrowBtn, label }) {
  const anims = [
    riseIn(voiceBtn, 0, 620),
    riseIn(arrowBtn, 140, 560),
    label.animate(
      [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }],
      { duration: 380, delay: 560, fill: 'both', easing: easeOut })
  ];
  // tap during the entrance → jump to the end state
  const finish = () => anims.forEach(a => a.finish());
  return { anims, finish, done: Promise.all(anims.map(a => a.finished)) };
}
```

CSS equivalent for one button:

```css
@keyframes riseIn {
  0%   { opacity: 0; transform: translateY(300px); animation-timing-function: cubic-bezier(.22,1,.36,1); }
  25%  { opacity: 1; }
  70%  { transform: translateY(-14px); animation-timing-function: cubic-bezier(.25,.8,.25,1); }
  100% { opacity: 1; transform: none; }
}
.voice-btn.entering { animation: riseIn 620ms linear 0ms both; }
.arrow-btn.entering { animation: riseIn 560ms linear 140ms both; }
.press-label.entering { animation: labelIn 380ms cubic-bezier(.22,1,.36,1) 560ms both; }
@keyframes labelIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
```
Note: in CSS, `animation-timing-function` inside a keyframe applies until the next keyframe, for every property. The JS version above matches the reference video exactly. Use it if the CSS one looks different.

---

## 5. What happens after the entrance
After the entrance finishes (940 ms), start the **idle timer**. After **3 s** with no input, start the **Voice button idle prompt "Hop + Sparkles"** (see `voice-button-hop-sparkles-spec.md`). Any tap or detected voice stops the prompt and resets the timer.

## Accessibility / edge cases
- **Reduced motion:** no travel. The Voice button fades in (opacity 0 → 1, 240 ms), the arrow fades in at +100 ms, and the label at +200 ms.
- **Re-entry:** if the buttons are already visible (for example, the question repeats on the same screen), don't replay the rise. Use a 200 ms fade only, or nothing.
- **Clipping:** the buttons start below the frame (Voice top edge at y ≈ 832, arrow at y ≈ 863). Clip to the screen so nothing draws over the home indicator area during the rise.
- **Input:** a tap on either button during the entrance calls `finish()` and handles the tap normally.

## Acceptance
- Frame-match the reference video within about 1 frame at 60 fps for: Voice overshoot (434 ms), Voice settled (620 ms), arrow overshoot (532 ms), arrow settled (700 ms), label settled (940 ms). In the video, add 400 ms to these times.
- Exactly one small overshoot per button (−14 px), and no scale change.
- The arrow always trails the Voice button. The label never appears before both buttons have passed their overshoot.
