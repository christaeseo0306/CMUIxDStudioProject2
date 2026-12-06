# Story building demo

Source: [Wizard of Oz flow, section 85:1684](https://www.figma.com/design/gNYR0HGCtsNLJgdDek1NA9/?node-id=85-1684).

Open the iPad at `/demo.html#story-choice` to start directly, or finish character setup and swipe the character to the TV. The handoff now continues into story building. The character name is carried into the prompts, scripted answers, and captions. Existing TV pairing remains active.

On the TV laptop open `/tv.html`. Enter its code under **Connect TV** on the iPad. The same token-paired relay carries story state as well as the character. Audience and session expiration are unchanged.

## Running the Wizard of Oz demo

1. Choose **Give me an idea!**. The other path shows Figma's unavailable message; tap the paper to dismiss it.
2. Continue from the adventure introduction.
3. Tap the microphone and allow microphone/speech access. Read the prepared audience script aloud in English. The answer shows interim words as the browser returns them, including partial phrases such as “she”. Tap the microphone again to finish; a natural browser stop also keeps the latest words. Tap the mic again to append more speech. Use **Type instead**, to the left of the microphone, to enter or correct an answer without the microphone; switching to typing preserves the current words. Answers are limited to 300 characters.
4. Review the transcript or typed text, then tap the arrow to confirm. Blank answers and active recognition cannot advance. Speech input accepts the audience’s actual words independently of the Figma sample answers.
5. At each image reveal, the iPad directs attention to the TV. After two seconds, the TV shows the next caption and scene. It stays visible until the iPad's **Continue on iPad** arrow is tapped.
6. Follow the big-wave setback, retry by reaching out, and safe return home. The ending stays on the TV.

**Demo controls** contains a screen selector, Previous/Next, **Start story building**, **Use Figma scripted answer**, and **Reveal TV scene now**. These allow the facilitator to rehearse, insert a sample answer explicitly, or reveal early. The public microphone never inserts a sample answer automatically. Going back cancels pending timers and restores the preceding TV scene. Reloading the current story URL retains answers and a completed reveal.

## Screen and reaction mapping

| iPad step | Reaction on TV |
| --- | --- |
| Path selection, introduction, what does Kylie see, why is her friend there | Character backdrop with “Look at your iPad!” |
| Confirm why answer | Reveal What if scene and two-line caption |
| What does Kylie do, how does she travel | Keep prior scene beneath “Answer questions on your iPad!” |
| Confirm sponge boat answer | Reveal Explore scene and sponge caption |
| Uh-oh, big wave | Keep prior scene while the facilitator advances the scripted narration |
| Advance big wave narration | Reveal faded setback scene with “But Kylie’s first try didn’t work.” |
| What would Kylie do differently | Keep setback under the iPad guidance overlay |
| Confirm reaching answer | Reveal retry scene and reaching caption |
| What happens after saving her | Keep retry scene under the guidance overlay |
| Confirm safe return | Reveal final caption and mark The end as the current stage |

The finalized progress labels are **What if / What happened / Explore / The end / My book**. The boat and retry scenes use Explore, the setback uses What happened, and the ending moves to The end. My book remains a future stage because no book screen is included in this Figma section.

## Images and later API integration

All five scenes currently reference the same `52892.png`, exactly as the supplied Figma uses its temporary illustration. No new story images were generated. Replace each `storyScenes[].image` in `src/story-flow.js` with its final local asset when available. Prompts, answers, captions, frame IDs, and progress stages are in the same script. The first question's grammar and the “happened” typo were corrected without changing the story facts.

`speech-recognition.js` uses the native `SpeechRecognition` / `webkitSpeechRecognition` interface with continuous recognition and interim results enabled. It rebuilds the result list so revised hypotheses replace earlier words rather than duplicating them. `StoryController` commits the transcript when recognition finishes and handles typing, cancellation, navigation, errors, and reveal timing. `story-ui.js` patches live words without rebuilding the screen or restarting the listening animation. `DeviceSession` transports completed answers as part of the existing paired story snapshot. Partial transcripts remain in the iPad UI until committed; Curio creates no audio recording files. The browser’s speech service may process microphone audio externally. TV captions/images and question order continue to follow the Wizard of Oz script; they are not generated from arbitrary answers yet.

On iPad, open the published HTTPS page in Safari and enable Siri if speech recognition is unavailable. [WebKit’s speech recognition documentation](https://webkit.org/blog/11648/new-webkit-features-in-safari-14-1/) describes its Siri dependency. Browser recognition timing varies; interim words are displayed immediately when results arrive, but the engine controls when they are returned. Microphone testing on the actual iPad remains necessary.

The shared voice component now has larger, higher-contrast expanding rings and a persistent listening outline around the microphone. Both the Design System preview and the prototype use it. Reduced-motion preferences keep a clear static listening indicator.

Validation covers the story route and relay plus interim revisions, final/interim merging, microphone errors, late-event cancellation, browser stop timeout, switching to typing, and actual words differing from the sample script. A local-only synthetic browser fixture verifies the visible “she” → “she was playing” update; it is excluded from the published build. Physical iPad Safari and the venue's TV/network still need a hardware rehearsal.


## Design System motion playground

Open https://curio-design-system.zippycup4096.chatgpt.site/#progress. The Story progress section sits under Components and uses the same `createStoryProgress` component as the TV. Click stages, use Previous/Next, Play/Pause stages, Replay motion, or Reset. The transition-duration slider ranges from 250 to 1200 ms; a reduced-motion toggle and the OS preference disable movement. Stage playback pauses on page hiding. The TV uses the same progress motion. A new scene waits 700 ms before its track and markers animate over 650 ms, allowing time to shift attention from the iPad. Repeated snapshots do not replay the reveal; returning to a hidden TV tab replays the current reveal. The image remains until the iPad continues. System reduced motion is respected.

The finalized TV scene layout follows Figma frame 88:2685: pale watercolor backdrop, 1400×760 notebook paper, fifteen punched holes, a 1287.037×723.958 image crop with cream edge gradients, and a 1200×160 description sheet. Existing scene imagery remains a placeholder. The new backdrop and description assets are original Figma downloads.

Browser verification: switched stages forward/back, replayed motion, changed duration, played to My book, toggled reduced motion, and reset. A sample-drawing handoff named Milo was swiped upward into the story choice screen; TV pairing and the character name persisted into questions and the first scene. The finalized TV assets loaded without console errors. This verifies browser behavior, not physical iPad/TV hardware.

Claude transition exploration is specified separately in `docs/claude-transition-exploration.md`; run it in an isolated worktree and review its findings before merging or publishing.


## Local character and drawing updates (not published)

At the user's request these changes are local only. The existing public test site remains at its previously published version until a later explicit request to publish.

- Completing drawing opens the illustrated character reveal. The WOZ demo uses the existing `ca973.png` Curio-style cup asset instead of the raw photo and drawn strokes. Naming, the send screen, and the TV handoff use that same prepared illustration. This is a scripted art-style substitution, not a live AI transformation. Raw drawing data is retained for returning to the drawing screen.
- From character reveal through naming and the pre-arrival send phase, the TV shows the Figma 456:8571 background and “Look at your iPad!” paper card with no character underneath. The character enters only when the swipe handoff arrives.
- Crayons slide out and return with a small spring overshoot and subtle tip bounce. Rapid selection reversals follow the same CSS transition; reduced motion makes selection immediate.
- Freehand crayon marks use a deterministic pigment/grain pattern with dry gaps and dense wax. Pencil remains a fine solid stroke. The same drawing renderer handles the drawing screen, redraws, and raw drawing snapshots. The WOZ illustration replaces the drawing at reveal, so the art-style hero is a prepared example rather than a rendering of arbitrary edits.
- Browser checks covered switching crayons both ways, drawing purple/yellow textured marks, undo/redo, the naming-stage TV waiting card, the illustrated hero and swipe handoff, and delayed progress from What if to Explore. The TV showed stage 0 with reveal pending before transitioning to stage 2 with a 650 ms track duration. No console errors were observed. Automated checks: 21 tests passed plus syntax/asset checks and static build.
