# Scene Reveal Motion Spec: "Pile in Place"

**Product:** Curio (Little Story Lab), a child-led storytelling app for iPad and TV, for children about 7 years old.
**Screen:** TV, during every story step (What if, What happened, Explore, The end).
**Moment:** Curio asks one or more questions on the TV, and the child answers on the iPad. Each question card **pops out of the center and stacks into a pile**. After the last answer, the pile pins onto a notebook page while the AI draws the picture. When the image is ready, **the page turns over** to show the illustrated page and its caption.
**Reference implementation:** `scene-reveal-reference.html` (attached). It is a working vanilla HTML/CSS/JS + Web Animations API version. **Treat its timings and keyframes as the source of truth.**

---

## 0. Prompt to paste into ChatGPT

> I'm building the TV-screen motion for a kids' storytelling app (1920×1080). I've attached two files:
> 1. `scene-reveal-motion-spec.md`, the motion spec: flow, event API, exact timings, easings, keyframes, layout coordinates and rules.
> 2. `scene-reveal-reference.html`, a working reference implementation in vanilla JS (Web Animations API).
>
> Please implement this in **[my stack: e.g. React + TypeScript / Next.js / plain JS]**.
>
> Requirements:
> - Match the spec's durations, easings and keyframes exactly. Don't add or "improve" motion.
> - Keep the four event-driven functions from the reference: `askQuestion(text)`, `markAnswered()`, `startDrawing()`, `revealImage(src, captionLines)`. Wire them to my app events (new question from the AI, answer submitted on the iPad, last answer done, image generation finished).
> - The question text animates **word by word** (default) or **line slide-in** (`textMode` option).
> - Question cards show **only the question**, never the child's answer.
> - The "please answer using mic" hint and arrow must **never be covered** by the card pile.
> - The "Drawing your idea…" waiting loop runs for as long as generation takes. Only turn the page once the image has loaded/decoded.
> - Author at 1920×1080 and scale to fit. Use the real assets from Figma (see section 9).
> - Expose sound hooks: `onSound('pop' | 'answered' | 'paper-slide' | 'pencil-loop-start' | 'pencil-loop-stop' | 'page-turn' | 'chime')`.
> - Cancelling or unmounting mid-sequence must leave no animations or timers running.
> - Include the reduced-motion fallback from section 8.
>
> First, read both files and tell me your implementation plan in 5–8 bullet points before writing code. At the end, list anything you couldn't match 1:1.

*(Fill in your stack before sending. If you can paste your existing TV screen component and the iPad↔TV event code, add: "Here is my current code; integrate into it.")*

---

## 1. Flow and event API

```
askQuestion(q1) → [child answers on iPad] → markAnswered()
askQuestion(q2) → [child answers]         → markAnswered()     ← 1 to N questions per scene
...
startDrawing()                            ← after the last answer; generation starts
[waiting loop, any length]
revealImage(imageSrc, captionLines)       ← when the AI image is ready
```

| Function | Trigger in the app | What happens |
|---|---|---|
| `askQuestion(text)` | AI sends a question | Older cards shift one level deeper into the pile. A new card pops out of the center with sparkles, then the question types in. The hint + arrow appear on the first question and stay. |
| `markAnswered()` | iPad answer submitted | The top card gives a small nod. |
| `startDrawing()` | Last answer done → image generation starts | Hint and arrow fade out. A notebook page slides up behind the pile, the pile pins onto it, and "Drawing your idea…" loops. |
| `revealImage(src, lines)` | Image ready | The question page turns over on its left edge and shows the illustrated page beneath. Sparkles, then the caption types in. |

## 2. Timeline (one scene with 3 questions; demo timing)

| t (ms) | Beat | Sound |
|---:|---|---|
| 0 | Q1 card pops (560 ms) + 4 sparkles | `pop` |
| 300 | Hint "please answer using mic" + arrow fade in (300 ms). The arrow bobs forever | — |
| 320 | Q1 text types in, word by word (120 ms per word) | — |
| *answer* | `markAnswered()`: nod (360 ms), then a 350 ms pause | `answered` |
| next | Q1 card slides into the pile (360 ms). Q2 pops on top | `pop` (slightly higher pitch) |
| … | Repeat for each question | |
| *last answer* | `startDrawing()`: hint/arrow fade out (300 ms). Page slides up (620 ms). Cards pin onto the page (420 ms, 40 ms stagger). "Drawing your idea…" fades in after 500 ms | `paper-slide`, `pencil-loop-start` |
| *image ready* | `revealImage()`: drawing label fades (200 ms). Page turns (950 ms). The shade on the new page fades (900 ms) | `pencil-loop-stop`, `page-turn` |
| +120 | 5 sparkles + caption types in | `chime` |

## 3. Layout (1920×1080)

| Element | Position / size | z-index | Notes |
|---|---|---:|---|
| Background | full frame `#FFFCF4` + crayon wash | 0 | Figma `image 120` |
| Question card | x 360, y 310, 1200×460 | 30 + index | Orange torn paper (Figma `Transcript Bubble`). Text 56 px Crimson Pro 600 `#3B3A30`, line-height 1.3, side padding 120 px, centered |
| Hint | x 408, y 796, width 1104, centered | **70** | "please answer using mic", 30 px, 600, `#5E6B3B` |
| Arrow | x 925, y 900, 70×70 | **70** | Bobs 0→14 px |
| Notebook page | x 100, y 33, 1720×1009, `#FDF3E2` | 9 (new) / 11 (question page) | Shadow `0 8px 22px rgba(120,90,40,.16)` |
| Punch holes | page-relative x 62, y 55. 16 holes, 29 px, gap 27.7 px | | `#FFFCF4` + inset shadow |
| Image window | page-relative x 126, y 17, 1581×861 | | Soft edges: `inset 0 0 70px 46px #FDF3E2` + `inset 0 0 0 6px #FDF3E2` |
| Caption | page-relative x 308, y 880, width 1104 | | 40 px Crimson Pro 600 `#5E6B3B`, line-height 1.35, centered |
| Cards pinned on page | page-relative x 260, y 277 | | Same screen position as before. Pile pose + `scale(.84)` |
| "Drawing your idea…" | page-relative, centered, y 870 | | Nunito 700 28 px `#5E6B3B` + pencil icon + 3 green dots |

## 4. Easing tokens

| Token | Value | Used for |
|---|---|---|
| `out` | `cubic-bezier(.2,.8,.2,1)` | default (pop, pile shift, page slide-up, line slide) |
| `back` | `cubic-bezier(.34,1.56,.64,1)` | cards pinning onto the page |
| `turn` | `cubic-bezier(.45,0,.25,1)` | page turn |
| `ease-out` | CSS keyword | word pop, sparkles, shade |
| `ease-in-out` | CSS keyword | loops (arrow, pencil, dots) |

## 5. Keyframes (exact)

**Card pop**, 560 ms, `out`
| offset | transform | opacity |
|---:|---|---:|
| 0 | scale(0) rotate(-8deg) | 0 |
| .6 | scale(1.08) rotate(1.5deg) | 1 |
| .82 | scale(.98) rotate(-.4deg) | 1 |
| 1 | none | 1 |

**Pop sparkles**: 4 four-point stars at (420,330), (1500,320), (1480,760), (440,760). Delay 140 + k·60 ms, 900 ms each: `scale(0) rot 0` → (.4) `scale(.8) rot 90°` → `scale(0) rot 180°, opacity 0`.

**Pile pose** for a card `d` levels under the top card (applied to older cards on each new question: 360 ms, delay 60 ms, `out`):
```
translate(-34·d px, -24·d px) rotate([0, -4.2, 3.4, -2.4, 3.8][min(d,4)] deg) scale(1 - 0.02·d)
```
The pile grows **up and to the left**, so it never covers the hint below the card.

**Question text, word-by-word mode** (default). Starts 320 ms after the pop begins. Each word takes 220 ms, `ease-out`, staggered 120 ms:
`opacity 0, translateY(10px) scale(.9)` → (.6) `opacity 1, translateY(-2px) scale(1.04)` → `none`

**Question text, slide-in mode**. Each line takes 620 ms, `out`, staggered 180 ms:
`opacity 0, translateX(-70px), clip-path inset(0 100% 0 0)` → `none, inset(0 0 0 0)`

**Answered nod**: 360 ms, `scale(1 → 1.03 → 1)`. The card **does not** change to show the answer.

**Hint/arrow**: fade in 300 ms at a 300 ms delay, on the first question only. Arrow loop: `translateY(0 → 14px)`, 600 ms, alternate, infinite. Fade out 300 ms at `startDrawing()`.

**Page slide-up**: 620 ms, `out`, `translateY(1150px)` → `none`.

**Pin cards**: move the cards into the page element first (commit their current transforms), then 420 ms, `back`, stagger 40 ms: current pose → `pilePose(d) scale(.84)`.

**Waiting loop**: pencil `rotate(-12deg) translate(-4px,2px)` ↔ `rotate(10deg) translate(4px,-2px)`, 260 ms, alternate. Dots `translateY(0 ↔ -10px)`, 300 ms, delay k·100 ms. It must loop for any length of time.

**Page turn**: 950 ms, `turn`, `transform-origin: left center`, `backface-visibility: hidden`
| offset | transform |
|---:|---|
| 0 | perspective(3200px) rotateY(0) |
| .15 | perspective(3200px) rotateY(-12deg) ← lifts a little first |
| 1 | perspective(3200px) rotateY(-100deg) |

At the same time, the shade on the new page (`linear-gradient(90deg, transparent, rgba(60,40,20,.25))`) fades from opacity .9 to 0 over 900 ms, `ease-out`.

**Reveal sparkles**: 5 at (300,130), (1640,150), (1660,760), (260,780), (960,90). Delay i·110 ms, scale .9.

**Caption**: same text animation as the questions, starting 120 ms after the turn ends.

## 6. Rules (do / don't)

- ✅ Cards show **questions only**. No answers on the TV.
- ✅ Every new card pops from the **center**, right on top of the pile.
- ✅ The hint and arrow stay visible for the whole question phase and are never covered.
- ✅ Turn the page only after the image has loaded (`img.decode()`). Never show a broken or half-loaded image.
- ✅ Same rhythm in every scene. Only the number of cards changes.
- ❌ No confetti here. That is saved for the final book reveal.
- ❌ No full-screen flashes, and no blinking faster than 3 times per second.
- ❌ Don't add extra bounces or delays. Card-to-card transitions stay under 0.6 s.

## 7. Edge cases

- **1 question:** no pile, same flow.
- **More than 4 questions:** cap the pile pose at depth 4 (cards deeper than that reuse pose 4). Optionally hide cards deeper than 3.
- **Generation fails or times out:** keep the waiting loop calm, show "Let's try again" on the iPad, and never call `revealImage` with a broken source.
- **Interrupted / scene skipped:** cancel all animations and clear the layer.

## 8. Reduced motion

If `prefers-reduced-motion: reduce` is set, or for a calm mode:
- Cards fade in (200 ms) with no pop or rotation.
- Text appears all at once.
- The pile still offsets, with no motion.
- The reveal is a 400 ms crossfade instead of the page turn. The waiting dots stay but the pencil doesn't wiggle.

## 9. Assets from Figma (file "Projects (Stacie's and Andrew's)", section "New Design")

| Asset | Layer | Export |
|---|---|---|
| Question card shape | `Transcript Bubble` (TV frame 109:1984) | SVG, or the PNG with its watercolor texture |
| Background | `image 120` | PNG 1920×1080 |
| Notebook page with holes | `Group 25` (109:1957) | SVG/PNG, or build it in CSS as in the reference |
| Image soft-edge mask | `Corner_gradient dim` | Or use the CSS inset shadow from the reference |
| Illustration | from the AI (placeholder: `Image` 109:1976) | 1581×861 area, `object-fit: cover` |

## 10. Acceptance checklist

- [ ] Each new question card pops from the center (0 → 108% → 100%) on top of the pile.
- [ ] Older cards shift up-left into a tilted pile. The hint and arrow stay visible and are never covered.
- [ ] Question text types word by word (120 ms per word), or slides in per line in slide mode.
- [ ] Cards never show the child's answer.
- [ ] `startDrawing()` slides the page up and pins the pile onto it. "Drawing your idea…" loops indefinitely.
- [ ] The page turns only after the image has decoded. It lifts slightly first, then turns away on its left edge.
- [ ] The caption types in after the turn. Sparkles are subtle. No confetti.
- [ ] Works with 1–4+ questions.
- [ ] Unmounting mid-sequence leaves nothing running.
- [ ] Reduced-motion path works.
- [ ] Only `transform`, `opacity` (and `clip-path` for slide mode) are animated. Runs at 60 fps on the demo machine.
