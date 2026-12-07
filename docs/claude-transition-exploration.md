# Curio screen-transition exploration

## Request

Explore and prototype improved screen transitions for Curio. The current transitions feel abrupt and awkward. Provide a few concrete motion directions, then implement a reversible exploration in this isolated checkout so we can compare them in the browser. This is an exploration, not a production rollout.

Work only in this checkout and its `codex/claude-motion-exploration` branch. Another agent is editing and publishing the main prototype. Do not edit that agent's checkout, publish the shared Site, push branches, merge, or change sharing/backend infrastructure. Do not revert unrelated changes, especially `docs/questioning-principles.md`.

## Product and demo context

Curio helps children aged 7–9 turn a photographed object into a character and build a story. The demo uses an iPad for input/drawing and a laptop-connected TV for the story scene. TV pairing already works through a token-scoped relay.

Story questions, scene images, and captions currently follow a Wizard of Oz script. Audience members will read a prepared script. Voice recognition is real browser speech recognition and displays literal interim words. The local WOZ prototype now replaces a successful, non-empty completed recording with the preset answer for that question and current character name. Silence or errors do not fill a preset. Keep this completion behavior intact. **Type instead**, to the left of the mic, provides keyboard input. Keep these input behaviors intact.

The visual language is warm paper, watercolor and handmade shapes, Curio lime, Lateef story text, and League Spartan interface text. Motion should make attention shifts and object continuity understandable while feeling playful and calm. Avoid flashing, constant bouncing, oversized zooms, or decorative effects that compete with the child's character and story.

## References

- Full prototype: https://curio-design-system.zippycup4096.chatgpt.site/demo.html
- Story-only entry: https://curio-design-system.zippycup4096.chatgpt.site/demo.html#story-choice
- TV: https://curio-design-system.zippycup4096.chatgpt.site/tv.html
- Design System motion playground: https://curio-design-system.zippycup4096.chatgpt.site/#progress
- Character setup Figma: https://www.figma.com/design/wKPbHi7pDBayw9DTtTrcrm/Sketches?node-id=388-4993
- Story flow Figma: https://www.figma.com/design/gNYR0HGCtsNLJgdDek1NA9/?node-id=85-1684
- Final generated-scene TV design: https://www.figma.com/design/gNYR0HGCtsNLJgdDek1NA9/?node-id=88-2685

Use the checkout's existing assets and components. Do not generate new art or make up new screens. If Figma access is unavailable, explore the existing rendered screens and document the fidelity limit.

## Actual flow

1. Demo device selection → Start.
2. Onboarding: Find something → Bring it to life → Build its story → Become a book. Horizontal swiping and navigation controls already work; direction must match the gesture and support going back.
3. Find my character → camera/object selection → capture → confirm object.
4. Draw on the object → character reveal with confetti → name entry.
5. Swipe the character upward: it exits through the iPad's top, arrives through the TV's bottom, then the iPad automatically opens the story-start choices. Preserve the character name, drawing/photo, handoff ID, and device session.
6. Give me an idea → adventure introduction → first question → live/typed answer → explicit Next confirmation → follow-up question.
7. Confirm the grouped answers → iPad “Look at your TV” loading cue → TV reveals scene image and caption → explicit continue back to the next iPad question.
8. Sponge-boat attempt → big-wave setback → retry by reaching out → safe return home.

Progress labels in the finalized TV UI are **The beginning / First try / Try again / The end**. Book Preview comes after the fourth stage; My book is no longer a progress stage. Do not infer story completion from an animation ending.

## Read these files first

| File | Responsibility |
| --- | --- |
| `src/demo.js` | Character screens, `go()`/`render()`, onboarding slide transitions, `sendCharacter()`, handoff timers, TV snapshots |
| `src/demo.css` | Fixed 1180×820 iPad scene, onboarding keyframes, character exit/confetti |
| `src/story-controller.js` | Speech lifecycle, answer confirmation, question navigation, reveal timing and cancellation |
| `src/story-flow.js` | Explicit question sequence, scene/caption mapping and progress stages |
| `src/story-ui.js` | iPad question/loading screens and finalized 1920×1080 TV scene renderer |
| `src/story.css` | Question, answer, overlay, TV paper/image/caption layout |
| `src/story-progress.js`, `src/story-progress.css` | Shared progress component and its motion |
| `src/progress-playground.js` | Design System stage playback, timing/reduced-motion controls |
| `src/tv.js`, `src/tv.css` | Paired display updates, character entrance, dimension changes |
| `src/session-client.js` | Snapshot publishing/polling; transport behavior should stay unchanged |
| `src/speech-recognition.js` | Live interim transcription, stop/error/cancellation handling |
| `src/components.js`, `src/components.css`, `src/tokens.css` | Shared components, listening rings, loading dots, design tokens |
| `docs/story-building-demo.md` | Current demo behavior and constraints |

Inspect the actual checkout before deciding what is already implemented; the main agent may have made more changes since this brief was written.

## Exploration deliverables

1. Audit the transitions you can actually observe. For each awkward transition, explain the visible discontinuity and the user action that triggers it. Separate observed issues from hypotheses.
2. Propose three comparable directions, such as quiet paper dissolves, directional paper-page motion, and object-continuity motion. Show the tradeoffs in a concise table; choose a direction per transition family rather than forcing one effect everywhere.
3. Add a clearly labeled, local-only motion exploration with a way to switch variants and replay the same transition. Reuse existing screens and assets. Do not replace the live product's flow with a concept presentation.
4. Cover at least: adjacent onboarding swipe, ordinary question-to-question, answer confirmation into loading, TV image/caption reveal, return of attention to iPad, character reveal into name entry, and iPad-to-TV character handoff.
5. Put duration/easing decisions in one small configuration surface. Start with roughly 200–400 ms for ordinary transitions and 500–900 ms for the character handoff, then tune from observation. These are exploration starting points, not hard requirements.
6. Write `docs/transition-exploration-results.md` with your recommendation, variants, timing table, files changed, exact preview links/steps, what you verified, and any device limitations. End with a small proposed integration sequence that another agent can review and cherry-pick.

## Constraints and acceptance criteria

- Keep current layouts, type, color, original artwork, accessibility labels, and screen order. No redesigned screens.
- Motion communicates what changed and where to look. Keep spoken/live text stable; a word arriving must not remount the screen or restart the mic animation.
- Do not animate each partial speech result, auto-confirm an answer, fill a sample answer from the public mic, or advance a question because its animation finished.
- Maintain explicit input/confirmation boundaries and the current WOZ timing controls.
- Stage changes should animate the progress track and current marker coherently; revisiting a stage must work in reverse.
- Preserve the latest approved TV scene while awaiting the next reveal. No empty white frames, image-load flashes, or late callbacks replacing a newer scene.
- A paired TV uses polling, not frame-accurate synchronization. Do not assume clocks match or require the TV to acknowledge an animation frame. Use the existing handoff ID to avoid duplicate entrances on repeated snapshots.
- Cancel outgoing animation work and timers when navigating, restarting, closing the page, or changing variants. Handle repeated taps and interrupted/reversed transitions.
- During a transition, the outgoing view must not remain focusable or clickable. Restore usable focus in the incoming view. Preserve typed text, drawing state, and name.
- Respect `prefers-reduced-motion` with immediate or restrained alternatives. Keep all controls usable when animation is disabled.
- Keep touch swipes functional on iPad and page geometry stable in both portrait and landscape browser viewports. Do not claim physical iPad/TV validation if you only used desktop browser emulation.
- Prefer dependency-free CSS/Web Animations APIs. Do not install a new framework or animation package for this exploration.
- Stay focused: no AI/provider setup, camera rewrites, authentication changes, backend changes, new generated images, deployment, or unrelated cleanup.

## Run and verify

This is a dependency-free HTML/CSS/JavaScript project; Node 20.11+ is sufficient.

```sh
PORT=4189 npm run dev
```

Open the printed localhost URL. Keep this port separate from the main agent's preview. Start at `/demo.html` for the whole flow, or use `/demo.html#drawn` to load the sample drawing and rehearse reveal → name → handoff without opening a real camera. Use Demo controls to navigate the supplied screens and insert sample answers when useful.

If two-device testing is needed, the paired relay already exists. Use fresh test tabs and an artificial character/name. Browser pairing alone does not verify the venue's hardware/network.

```sh
npm run check
npm test
npm run build
```

Use browser interaction to check the actual motion, including rapid navigation and reduced motion. Add tests only where changed timing/state logic warrants them; do not add tests that simply repeat CSS declarations. Report exactly what was tested. Leave the exploration in its own branch for review; do not merge or publish it.
