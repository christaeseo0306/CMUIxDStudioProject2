# Explore the completed-story transition into Book Preview

## Task

Explore three distinct, creative motion directions for the moment the final **The end** stage completes and the finished story becomes a book. Build opt-in, replayable explorations for review; do not pick or publish a production default yet.

This is a Curio Wizard of Oz prototype for children ages 7–9. The physical demo uses an iPad controller and a TV connected to a laptop. Motion should feel handmade, celebratory, and understandable, with a satisfying physical connection between the story page and the book cover.

## Current project and references

- Repository: `/Users/christaeseo/Documents/ChatGPT/AI X Children/CMUIxDStudioProject2`
- Shared prototype: https://curio-design-system.zippycup4096.chatgpt.site/demo
- TV: https://curio-design-system.zippycup4096.chatgpt.site/tv
- Design System: https://curio-design-system.zippycup4096.chatgpt.site/
- Readable Figma book section: https://www.figma.com/design/wKPbHi7pDBayw9DTtTrcrm/Sketches?node-id=501-3794
- Book frames: cover `501:3863`; story pages `501:3795`, `501:3806`, `501:3817`, `501:3828`, `501:3839`; The End `501:3850`.
- Vanilla HTML, CSS, and JavaScript; no framework or animation dependency is installed.

Use an isolated `codex/book-preview-motion-exploration` branch/worktree. Another agent is updating narration and progress in the working project; preserve its changes and the user's unrelated edits in `docs/questioning-principles.md`.

Current book title: **Kylie and the Kitchen Sea**. Keep this title and its saved narration.

## Updated story stages

The progress bar has exactly four stages. **My book has been removed. Book Preview follows the completed fourth stage; it is not a fifth progress node.**

| Stage | Questions and story events |
| --- | --- |
| The beginning | The kitchen floods; what happens to Kylie; why the flood happens. |
| First try | Kylie uses a sponge as a boat and wants to reach the top of the kitchen. |
| Try again | A wave pushes the sponge away; Kylie adapts and paddles with a spoon. |
| The end | Kylie reaches safety and goes home with her friend. |

Each `storySteps` entry has an explicit `stage` (0–3). Scene reveals use those same four stages. Do not infer stages from question wording or transcript contents.

## Existing behavior to preserve

1. The last TV scene finishes its image/caption reveal. The progress component marks all four stages complete.
2. On the iPad, **Open finished storybook** becomes available after the TV reveal completion gate.
3. The iPad action creates `story.book` at page 0 and publishes the snapshot through the existing protected paired-device relay.
4. The TV switches to the book cover. The iPad becomes a simple book remote.
5. The book runs cover → five story pages → The End, with forward/backward page folds and Read again.

Explore the visual handoff between steps 1–4, without changing when the user is allowed to advance. An animation ending must never create a second book or advance a question.

**iPad:** Keep the Curious bubble, title, position, narration/replay controls, and page buttons. The user explicitly removed the miniature book/TV preview from the iPad. Do not reintroduce it. A brief supporting gesture, paper ripple, or celebratory feedback on the remote is welcome; the book formation itself belongs on TV.

**Narration:** Each book page automatically plays a saved ElevenLabs recording on the iPad. Forward buttons and forward swipes unlock only after that recording's real playback completion event. Back remains available. Preserve this gate, replay behavior, and browser audio activation. Do not add live TTS, paid generation calls, timers that pretend narration has finished, or a second TV audio output.

## Three directions to explore

Treat these as starting points; improve them if another physical metaphor is clearer.

### A. The story folds into its cover

- The fourth progress node gives a satisfying final pop/checkmark.
- The final story sheet lifts at a corner, gathers a small stack of pages, and folds toward the spine.
- The stack settles into the supplied book cover with a short overshoot and soft paper shadow.
- Keep the title readable at the final landing. Avoid a long spin or a generic fade-to-white.

### B. A crayon draws the book into being

- A short lime/orange crayon gesture travels from the completed progress track toward the final page.
- The gesture traces a spine or outline; the story page compresses into the book's pages.
- The cover swings into place and the crayon gesture resolves into a small celebratory flourish.
- Reuse the existing crayon reveal language and original local artwork; do not redraw supplied Figma assets.

### C. A playful paper-stage reveal

- Completion sparks or paper shapes briefly gather around the final stage.
- The story sheet separates into a few layered paper surfaces that uncover the finished book.
- The cover arrives with a physical lift/settle and restrained spring.
- The reveal should feel like the story became an object, rather than a different page simply appeared.

Make the options visibly different in rhythm, trajectory, and visual metaphor. Target about 1.2–2.2 seconds for the handoff, followed by a readable resting cover. Treat duration as exploratory, not a fixed requirement.

## Useful implementation points

- `src/story-progress.js`: `createStoryProgress`, `setStage`, `setComplete`, `progressLabels`.
- `src/story-flow.js`: explicit question stages and `storyProgressStage`.
- `src/story-reveal.js`: actual TV image/caption completion phases.
- `src/story-controller.js`: `startBook`, `turnBook`, `reopenBook`; iPad controls own navigation.
- `src/demo.js`: final scene gate, book actions, narration completion gate.
- `src/tv.js`: incoming paired snapshots, `replaceScene`, book rendering/cleanup.
- `src/book-flow.js`: page cursor, `turnId`, creation date; page 0 is the cover.
- `src/book-ui.js`: `renderBookTV`, `renderBookIPad`, `animateBookTurn`.
- `src/book.css`, `src/story-progress.css`: existing page folds and progress motion.
- `src/voiceover-player.js`: cancellation-safe playback completion callback.

The state stays `screen: 'story-ending'` with `story.book` present while reading. **Do not invent new top-level screen IDs or a new relay service.** A TV refresh/restored book should show its stable current page without replaying the creation transition. Use the book `turnId`/a one-shot handoff identity to distinguish a new handoff from repeated polling snapshots.

Local artwork includes `ca848.png` (cover), `52892.png` (temporary story art), `74925.png` (ending decoration), `028fc.png` / `f21b1.png` (spine textures), `db34d.svg` / `ba0af.svg` (page stacks), and the Curious bubble assets. Reuse them directly. Preserve SVG root dimensions and scale wrappers when needed.

## Deliverables

1. Three opt-in, replayable variants, reachable from an exploration panel in the existing Design System or a clearly documented local demo route. Keep them isolated from the production default.
2. A short note for each: concept, timing beats, iPad/TV relationship, and why the story-to-book connection is legible.
3. A recommendation with its tradeoffs, after comparing the running variants.
4. Exact files changed and local preview instructions.

## Validation

- Run `npm run check`, `npm test`, and `npm run build` after integration.
- Exercise the normal final-scene handoff, replay of each variant, rapid repeated taps, navigating back/restarting, reconnecting, and refreshing during/after the handoff.
- Duplicate snapshots must not replay the transition or reset the page.
- Clean up transient layers, event listeners, animation objects, and timers.
- Respect reduced motion: show the completed progress and cover directly, with a short opacity change at most.
- Confirm the iPad still has no miniature preview and that narration still gates forward book navigation.
- Do not publish, alter sharing, or merge the exploration into the active prototype without a follow-up request selecting the direction.
