# Draw → Hero Transition Spec — "Glow-up Spin" (Little Story Lab, iPad)

Implement the transition from **Draw — 1. Start** (photo of a cup + the child's doodle) to **Personality — Voice Idle** (the illustrated cup hero).
Reference: `S3-glow-up-spin.mp4` (60 fps, includes the synthesized sound; the kids' cheer is not in the video yet). Sound assets: `confetti-pop.wav` + `kids-yay.wav` (to be added).

**Why this motion:** before anything moves, **the child's own strokes light up**. That reads as "my drawing is powering this". Then the cup crouches, jumps, spins edge-on and flashes into the illustrated hero, which drops and lands. The current crossfade reads as one cup being swapped for a different cup. Here the child's drawing is the visible cause of the transformation.

Timings are **final at 1× speed**, about 2.7 s from tap to settled. Don't stretch them.

---

## Layers (frame 1180 × 820 pt, top-left origin)

| Layer | Screen | Position / size | Notes |
|---|---|---|---|
| Paper background | Draw | full frame | Watercolor paper texture (+ white status-bar strip y 0–36) |
| Cream background | Hero | full frame | `#FFFDF8`. Starts hidden (opacity 0) above the paper |
| Spiral holes row | Draw | x 0, y 36 · 1180×64 | Exits |
| Tool tray group | Draw | x 950, y 120 · 230×680 | Undo/redo, crayon tray, green → button. Exits |
| Home indicator | Draw | bottom | Fades |
| Banner ("Add eyes, a smile, a hat…") | Draw | center (590, 158) · 720×120 | Swaps to hero bubble |
| **Cup group** (photo + child's strokes) | Draw | x 358, y 284 · 452×420 | **Animate as one unit**, with `transform-origin: 50% 100%`. Inside it, the **photo** and the **strokes** must stay separate layers (the glow and brightness are applied to each one separately) |
| **Hero** (illustrated cup) | Hero | x 313, y 178 · 554×530 | Already rotated 17.6° in the asset. `transform-origin: 50% 100%` |
| Confetti left / right | Hero | L x 58, y 158 · 254×550 / R x 840, y 148 · 270×539 | Crayon ribbons, stars, squares |
| Hero bubble ("Say hi to your hero!") | Hero | center (590, 158) · 720×160 | Same center as the Draw banner |
| FX layer | — | full frame, above hero, below bubble | Tap ring, dust puffs, particles |

Z-order (bottom → top): paper, cream, holes/tools/home, banner, confetti L/R, cup, hero, FX, hero bubble.

---

## Timeline (t = 0 at the tap on the green → button)

| t (ms) | What happens |
|---|---|
| 0 | Tap ring on the → button |
| 150–670 | Drawing UI exits (tray slides right, holes slide up, home indicator fades) |
| 300–900 | **Glow-up**: the child's strokes glow yellow and pulse twice. The photo brightens slightly |
| 800–978 | Crouch (anticipation) |
| 978–1275 | Jump up to −60 |
| 1150–1600 | Background crossfades paper → cream |
| 1275–1340 | **Spin**: the cup turns edge-on (scaleX → 0) |
| 1300–1820 | **Flash**: a soft white-yellow light burst at the cup |
| 1320 | Particle burst |
| **1340** | **Swap**: the cup is hidden and the hero appears edge-on |
| 1340–1620 | Hero spins open (scaleX 0 → 1.05 → 1), very bright → normal |
| 1620–1802 | Hero drops to the ground |
| 1802–2040 | Landing: squash → settle |
| **1835** | **SFX: confetti pop + rustle + sparkles** |
| 1950 | SFX: kids "Yay!" cheer (recorded file, see §9) |
| 1850–2560 | Confetti L/R spring out |
| 1900–2680 | Banner → hero bubble swap, then the text fades up |

---

## 1. Tap feedback (t = 0)
Ring centered on the → button (center ≈ 1118, 738), Ø 76, 4 px white border:
`opacity .9 → 0`, `scale(.7) → scale(1.6)`, **450 ms**, `cubic-bezier(.22,1,.36,1)`.

## 2. Drawing UI exit (t = 150)
| Element | From → To | Duration | Delay | Easing |
|---|---|---|---|---|
| Tool tray group | `translateX(0)`, opacity 1 → `translateX(280px)`, opacity 0 | 520 ms | 150 | `cubic-bezier(.55,0,1,.45)` (easeIn) |
| Holes row | `translateY(0)`, opacity 1 → `translateY(-70px)`, opacity 0 | 460 ms | 210 | same |
| Home indicator | opacity 1 → 0 | 300 ms | 150 | linear |

## 3. Glow-up (t = 300)
**Strokes layer** (child's doodle only), `filter: drop-shadow(...)`, **600 ms**, `cubic-bezier(.65,0,.35,1)`. The glow **holds** at the last value until the swap.

| offset | abs t | filter |
|---|---|---|
| 0.00 | 300 | `drop-shadow(0 0 0 rgba(255,200,40,0))` |
| 0.30 | 480 | `drop-shadow(0 0 9px rgba(255,200,40,1))` |
| 0.55 | 630 | `drop-shadow(0 0 3px rgba(255,200,40,.6))` (dip = pulse) |
| 1.00 | 900 | `drop-shadow(0 0 12px rgba(255,200,40,1))` (hold) |

**Photo layer:** `filter: brightness(1)` → `brightness(1.25) saturate(.8)`, same 600 ms, same easing, hold.
Native equivalent: a yellow outer glow on the stroke paths (radius 0 → 9 → 3 → 12 pt).

## 4. Cup: crouch → jump → spin (t = 800, duration 540 ms)
`transform-origin: 50% 100%`. Per-segment easing; the overall timing is linear.

| offset | abs t | transform | easing to next |
|---|---|---|---|
| 0.00 | 800 | `none` | easeOut |
| 0.33 | 978 | `scale(1.08, 0.88)` (crouch) | easeOut |
| 0.88 | 1275 | `translateY(-60px) scale(0.96, 1.06)` (apex) | easeIn |
| 1.00 | 1340 | `translateY(-60px) scale(0, 1.02)` (edge-on) | — |

At **t = 1340**, hide the cup instantly (opacity 0).

Easings: easeOut `cubic-bezier(.22,1,.36,1)` · easeIn `cubic-bezier(.55,0,1,.45)` · soft `cubic-bezier(.25,.8,.25,1)` · gravity `cubic-bezier(.45,0,.9,.55)`.

## 5. Flash + particles (FX layer)
- **Flash** (t = 1300): a 640×640 circle centered at (590, 395), `radial-gradient(circle, #fff 0%, rgba(255,250,225,.9) 30%, rgba(255,240,200,0) 68%)`.
  Keyframes: `0: opacity 0, scale(.2)` → `0.3: opacity 1, scale(1)` → `1: opacity 0, scale(1.4)`. **520 ms**, easeOut.
- **Particles** (t = 1320): 18 pieces from (590, 395), mixing 5-point stars, dots and rounded squares. Size 9–18 px. Colors `#E8346B #F4B324 #3F6FD8 #8E5BC8 #FF8A1F`.
  Each starts 140 px out, flies to 220–320 px (y × 0.8) on a random angle, spins ±270° and fades in its last 30%. Duration 650–950 ms, easeOut.

## 6. Background swap (t = 1150)
Cream layer `opacity 0 → 1`, **450 ms**, `cubic-bezier(.65,0,.35,1)`.

## 7. Hero: spin open → drop → land (t = 1340, duration 700 ms)
`transform-origin: 50% 100%`, opacity 1 from 1340.

| offset | abs t | transform | filter | easing to next |
|---|---|---|---|---|
| 0.00 | 1340 | `translateY(-60px) scaleX(0)` | `brightness(2)` | easeOut |
| 0.25 | 1515 | `translateY(-60px) scaleX(1.05)` | (interpolating) | soft |
| 0.40 | 1620 | `translateY(-60px) scaleX(1)` | `brightness(1.3)` | gravity |
| 0.66 | 1802 | `translateY(0) scale(1)` (touchdown) | `brightness(1)` | soft |
| 0.80 | 1900 | `scale(1.1, 0.9)` (squash) | | soft |
| 1.00 | 2040 | `none` | | — |

## 8. Confetti (t = 1850) & bubble swap (t = 1900)
- Confetti left: `transform-origin: 100% 50%` · `opacity 0, scale(.2) rotate(18deg)` → `0.65: opacity 1, scale(1.06) rotate(-2deg)` → `none`. **640 ms**, easeOut. Right: mirrored (`origin 0% 50%`, rotate −18° → 2° → 0), delay +70 ms.
- Draw banner: `opacity 1 → 0`, `scale(1) → scale(.9, .8)`, **240 ms**, easeIn (t = 1900).
- Hero bubble (t = 2060): `opacity 0, scale(.85, .7)` → `0.6: opacity 1, scale(1.04, 1.06)` → `scale(1)`, **520 ms**, soft.
- Bubble text (t = 2320): `opacity 0, translateY(8px)` → `opacity 1, none`, **360 ms**, easeOut.

## 9. Sound (t = 1835, right after touchdown)
Use **`confetti-pop.wav`** (1.0 s, 48 kHz stereo) and start it at **1835 ms**. It contains, in order:

| t in file | Part |
|---|---|
| 0–90 ms | **Pop**: band-passed noise crack (1.8 kHz) + low thump (190 → 55 Hz) |
| 20–850 ms | **Paper rustle**: high-passed noise (5.2 → 2.6 kHz), fading |
| 40–740 ms | **Sparkles**: 12 glassy triangle-wave "tinks" (C7–D8), panned left/right |

### Kids' "Yay!" cheer (second layer, a recorded file)
A real kids' cheer can't be synthesized convincingly, so add a **recorded** kids' "Yay!" as a second audio layer:
- **Start:** t = **1950 ms** (≈ 115 ms after the pop, so the cheer rides on top of the rustle and sparkles).
- **Length:** trim to ≤ 1.2 s, with a 150 ms fade-out.
- **Level:** about −8 dB relative to `confetti-pop.wav`. The sparkles should still be audible under the cheer.
- **Sound:** a small group (3–6 kids), bright and close, with no adult voices and no music.
- File name: `kids-yay.wav`. **Placeholder: the designer supplies the file.** Check that its license allows use in the app.

Rules (both layers):
- Play only when the screen change came from a child's tap (an audio-unlock gesture). Respect the app's mute and system silent settings.
- Peak ≈ −3 dBFS in `confetti-pop.wav`. Mix the whole cue at about −6 dB under the app's music or voice.

Optional: generate `confetti-pop.wav` at runtime with the Web Audio API instead (same sound):

```js
function noiseBuf(ac,dur){const b=ac.createBuffer(1,Math.ceil(ac.sampleRate*dur),ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return b}
function confettiSound(ac){
  // ac: a running AudioContext (resume it inside a user tap first)
  const t=ac.currentTime+0.01, out=ac.createGain(); out.gain.value=0.9; out.connect(ac.destination);
  // 1) pop: short bandpassed noise crack + low thump
  const n=ac.createBufferSource(); n.buffer=noiseBuf(ac,0.12);
  const bp=ac.createBiquadFilter(); bp.type='bandpass'; bp.frequency.value=1800; bp.Q.value=0.8;
  const ng=ac.createGain(); ng.gain.setValueAtTime(0.0001,t); ng.gain.exponentialRampToValueAtTime(0.9,t+0.004); ng.gain.exponentialRampToValueAtTime(0.0001,t+0.09);
  n.connect(bp).connect(ng).connect(out); n.start(t); n.stop(t+0.12);
  const o=ac.createOscillator(); o.type='sine'; o.frequency.setValueAtTime(190,t); o.frequency.exponentialRampToValueAtTime(55,t+0.12);
  const og=ac.createGain(); og.gain.setValueAtTime(0.0001,t); og.gain.exponentialRampToValueAtTime(0.7,t+0.006); og.gain.exponentialRampToValueAtTime(0.0001,t+0.16);
  o.connect(og).connect(out); o.start(t); o.stop(t+0.18);
  // 2) paper rustle: highpassed noise, falling
  const r=ac.createBufferSource(); r.buffer=noiseBuf(ac,0.9);
  const hp=ac.createBiquadFilter(); hp.type='highpass'; hp.frequency.setValueAtTime(5200,t); hp.frequency.exponentialRampToValueAtTime(2600,t+0.8);
  const rg=ac.createGain(); rg.gain.setValueAtTime(0.0001,t+0.02); rg.gain.exponentialRampToValueAtTime(0.16,t+0.06); rg.gain.exponentialRampToValueAtTime(0.0001,t+0.85);
  r.connect(hp).connect(rg).connect(out); r.start(t+0.02); r.stop(t+0.9);
  // 3) sparkles: little glassy tinks scattered over ~0.7s
  const R=Math.random, notes=[2093,2349,2637,3136,3520,4186,4699];
  for(let i=0;i<12;i++){const st=t+0.04+Math.pow(R(),1.6)*0.7, f=notes[Math.floor(R()*notes.length)]*(1+(R()-.5)*0.02), g0=0.10*(1-i/16);
    const s1=ac.createOscillator(); s1.type='triangle'; s1.frequency.value=f;
    const sg=ac.createGain(); sg.gain.setValueAtTime(0.0001,st); sg.gain.exponentialRampToValueAtTime(g0,st+0.004); sg.gain.exponentialRampToValueAtTime(0.0001,st+0.14+R()*0.1);
    const pan=ac.createStereoPanner?ac.createStereoPanner():null; if(pan){pan.pan.value=(R()-.5)*1.4; s1.connect(sg).connect(pan).connect(out)} else s1.connect(sg).connect(out);
    s1.start(st); s1.stop(st+0.3);}
}

// usage: inside the tap handler → const ac = new AudioContext(); await ac.resume();
// then at t = 1835 ms after the tap: confettiSound(ac);  and at t = 1950 ms play kids-yay.wav
```

---

## Accessibility / edge cases
- **Reduced motion:** keep the glow-up (it is a light change, not motion), then crossfade the cup → hero in place over 400 ms with no jump, spin or flash. Confetti fades in (300 ms). Keep the sound unless muted.
- **Photosensitivity:** the flash is a single soft radial glow (no strobe) and peaks once. Don't repeat it or make it full-screen white.
- **Double tap:** ignore taps on → while the transition runs (lock the input for 0–2680 ms).
- The glow must hug the **child's actual strokes** (stroke paths or a stroke-only layer), not the whole cup photo. That stroke glow is the whole point of the concept.
- The photo and the strokes move together as one group (one transform on the parent), so the doodle never detaches during the crouch, jump or spin.

## Acceptance
- Frame-match the reference video within about 1 frame at 60 fps for: glow peak (≈ 480 ms), glow dip (≈ 630 ms), crouch (≈ 978 ms), apex (≈ 1275 ms), swap (1340 ms), touchdown (≈ 1802 ms), squash (≈ 1900 ms).
- The glow pulses twice and is visible on the strokes before the cup moves.
- Exactly one spin, one flash, and one squash on landing.
- The confetti pop is audible at touchdown, and the kids' cheer comes in around 1.95 s. There is no horn or trumpet sound.
