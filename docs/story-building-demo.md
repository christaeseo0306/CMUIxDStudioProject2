# Story building demo

Source: [Wizard of Oz flow, section 85:1684](https://www.figma.com/design/gNYR0HGCtsNLJgdDek1NA9/?node-id=85-1684).

Open the iPad at `/demo.html#story-choice` to start directly, or finish character setup and swipe the character to the TV. The handoff now continues into story building. The character name is carried into the prompts, scripted answers, and captions. Existing TV pairing remains active.

On the TV laptop open `/tv.html`. Enter its code under **Connect TV** on the iPad. The same token-paired relay carries story state as well as the character. Audience and session expiration are unchanged.

## Scene motion: Pile in place

The supplied [motion spec](scene-reveal-motion-spec.md) and [HTML reference](scene-reveal-reference.html) now control story-building TV motion. This replaces the earlier right-to-left question slide and crayon scene reveal; the separate Design System crayon playground is retained.

Questions pop from the center over 560 ms, and older question cards move up-left into a pile. Words appear from the 320 ms text beat with 120 ms staggering; TV narration starts with that beat. `textMode: 'slide'` is also available. Confirming an iPad answer nods the question card for 360 ms, then pauses 350 ms. Child answers never replace TV question text.

After the last answer, the notebook slides up for 620 ms, cards pin onto it over 420 ms with 40 ms staggering, and the waiting pencil/dots run until the image is available. A successful image decode precedes the 950 ms left-edge page turn; caption words and narration begin 120 ms later. The existing 800 ms reading pause before the next question and the manual final scene → book handoff remain. The big-wave narration cards remain separate from the question pile.

`createSceneReveal` exposes `askQuestion`, `markAnswered`, `startDrawing`, `revealImage`, cleanup, and sound hooks. A room update preserves the controller across questions in a scene; repeated mic or narration snapshots never add another card. Reloading a completed reveal restores it without a second turn. Missing, failed or timed-out image loads retain the waiting page and offer Try again on iPad. Reduced motion uses 200 ms card fades, immediate text, and a 400 ms page crossfade; the pencil and arrow stop moving.

Validation: 74 automated tests, syntax/asset checks and build, plus browser checks of the complete three-question reference flow, the actual paired two-question story scene, failed image decode, cancellation with zero running animations, line-slide text, calm mode, and final book handoff. Physical iPad/TV frame-rate and HDMI audio testing remain a venue rehearsal task.

## TV guidance during story path selection

While iPad shows the two story-start options, TV retains the illustrated hero and “Kylie is ready for an adventure!” heading. A plain “Look at your iPad” label and the same downward arrow used by the storybook replace the dimmed attention popup. The arrow bobs with the book's 600 ms rhythm and stays still under reduced motion.

## Current paired layout (109:2199)

This section supersedes the earlier layout notes below. Reference: [revised TV and iPad screens](https://www.figma.com/design/gNYR0HGCtsNLJgdDek1NA9/?node-id=109-2199).

- TV shows the orange question card, microphone instruction, and bouncing downward arrow. The instruction and arrow appear when question narration starts. Generated scenes use plain captions with no description-paper bubble. TV has no story progress bar.
- iPad owns the four stages: **The beginning / First try / Try again / The end**. Answers use centered Lateef Regular at 56 px with 92% line height; long answers reduce to fit. The larger microphone and next controls follow the revised frame positions.
- While TV generates an image, iPad retains the last answer with its microphone disabled. During scene or question narration, iPad shows the monitor and “Creating your idea onto TV”; its microphone stays disabled. After a question has actually finished playing, the next arrow appears disabled until an answer exists. Speech recognition and typing then become available.
- A scene continues only after both its visual reveal and actual saved narration finish. After an 800 ms pause, the next question pushes in from the right. The watercolor background stays fixed; only the question and image/caption content groups move. Reduced motion skips the slide and arrow bounce.
- The setback retains both narration cards: **Uh-oh → another big wave → big-wave illustration and “But Kylie’s first try didn’t work.” narration → 800 ms pause → retry question**. Both cards advance automatically after their narration and the same short pause.
- The final scene remains until the iPad's next button opens the book. Book page narration, page-turn locks, approved illustrations, and caption corner positions are unchanged. No TV progress bar is carried into the book reveal.
- Paired narration plays on TV only. Click **Enable TV sound** on the laptop once; select the HDMI audio output in the laptop's system settings. Unpaired narration remains local. Playback failures keep the microphone locked and offer a retry.

Validation: 74 automated tests, syntax/asset checks and build; paired browser verification of question locks, typed-answer confirmation, image narration, setback continuation, and TV/iPad progress placement. Physical iPad Safari and HDMI audio still require a hardware rehearsal.

Narration completion responsiveness: same-browser paired screens receive the actual TV completion through a room-scoped local channel, without waiting for HTTP. Separate devices poll every 100 ms while narration is active, then return to 550 ms idle polling. Stale request IDs never unlock a new question; the relay remains the fallback when local channels are unavailable. The TV sends completion directly instead of also writing an intermediate ready state.

## Earlier implementation notes

## Running the Wizard of Oz demo

1. Choose **Give me an idea!**. The other path shows Figma's unavailable message; tap the paper to dismiss it.
2. Continue from the adventure introduction.
3. Tap the microphone and allow microphone/speech access. Read the prepared audience script aloud in English. The answer shows interim words as the browser returns them, including partial phrases such as “she”. Tap the microphone again to finish; a natural browser stop also completes the answer. On successful completion with recognized words, the live transcript switches to the preset answer for the current question, using the current character name. A new recording starts with fresh live words. Silence or a microphone error does not insert a preset answer. Use **Type instead**, to the left of the microphone, to enter or correct an answer without the microphone; switching to typing preserves the current words. Answers are limited to 300 characters.
4. Review the completed preset answer or typed text, then tap the arrow to confirm. Blank answers and active recognition cannot advance. Live words remain literal until recording finishes.
5. At each image reveal, the iPad directs attention to the TV. After two seconds, the TV shows the next caption and scene. It stays visible until the iPad's **Continue on iPad** arrow is tapped.
6. Follow the big-wave setback, retry by reaching out, and safe return home. The ending stays on the TV.

**Demo controls** contains a screen selector, Previous/Next, **Start story building**, **Use Figma scripted answer**, and **Reveal TV scene now**. These allow the facilitator to rehearse, insert a sample answer explicitly, or reveal early. In the current local WOZ prototype, successful voice completion inserts the current preset answer automatically; the facilitator button can also fill it without voice input. Going back cancels pending timers and restores the preceding TV scene. Reloading the current story URL retains answers and a completed reveal.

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

`speech-recognition.js` uses the native `SpeechRecognition` / `webkitSpeechRecognition` interface with continuous recognition and interim results enabled. It rebuilds the result list so revised hypotheses replace earlier words rather than duplicating them. `StoryController` supports an explicit `scriptedSpeech` option, enabled in the WOZ prototype: it displays literal interim words and commits the question’s preset only after successful, non-empty speech completion. With the option disabled, completed speech remains literal. Typing, cancellation, navigation, errors, and reveal timing retain their normal behavior. `story-ui.js` patches live words without rebuilding the screen or restarting the listening animation. `DeviceSession` transports completed answers as part of the existing paired story snapshot. Partial transcripts remain in the iPad UI until committed; Curio creates no audio recording files. The browser’s speech service may process microphone audio externally. TV captions/images and question order continue to follow the Wizard of Oz script; they are not generated from arbitrary answers yet.

On iPad, open the published HTTPS page in Safari and enable Siri if speech recognition is unavailable. [WebKit’s speech recognition documentation](https://webkit.org/blog/11648/new-webkit-features-in-safari-14-1/) describes its Siri dependency. Browser recognition timing varies; interim words are displayed immediately when results arrive, but the engine controls when they are returned. Microphone testing on the actual iPad remains necessary.

The shared voice component now has larger, higher-contrast expanding rings and a persistent listening outline around the microphone. Both the Design System preview and the prototype use it. Reduced-motion preferences keep a clear static listening indicator.

Validation covers the story route and relay plus interim revisions, final/interim merging, microphone errors, late-event cancellation, browser stop timeout, switching to typing, literal speech when scripted completion is disabled, and WOZ preset completion across all six questions, including silence, errors, rerecording, typing, and current character names. A local-only synthetic browser fixture verifies the visible “she” → “she was playing” update; it is excluded from the published build. Physical iPad Safari and the venue's TV/network still need a hardware rehearsal.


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

## Shared prototype publication

On December 6, 2026, the user approved publishing the completed local changes. Shared prototype version 9 is live at `https://curio-design-system.zippycup4096.chatgpt.site` (source `d6727bd88459e36260ff172c758027b9fbf9795d`, deployment `appgdep_6b15f29985488191a548b21bdd350c3c`). It includes the illustrated character, supplied confetti GIF, TV reveal and swipe-waiting screens, swipe guidance and handoff motion, fixed onboarding controls, TV progress motion, crayon texture and selection motion, and WOZ voice completion. Published artwork and GIF loading were verified in the browser. This supersedes earlier local-only status notes for these changes.

## Saved Curio voiceovers

`npm run voiceovers` reads the ignored `.env.local` settings `ELEVENLABS_API_KEY` and `ELEVENLABS_VOICE_ID`, then generates separate MP3 recordings for Curio’s setup instructions, story questions, transitions, and scene captions. `ELEVENLABS_MODEL_ID` optionally overrides `eleven_multilingual_v2`. `npm run voiceovers -- --plan` reports missing clips without making API calls. Filenames include a fingerprint of the spoken text, voice, model, format, and voice settings, so unchanged clips are reused and interrupted runs resume without regenerating saved clips. The generated manifest is `src/voiceover-assets.js`; recordings are in `assets/voiceover/`. Do not copy `.env.local` into a deployment checkout or browser build.

The first batch generated 42 clips (2,142 text characters, approximately 2.57 MB). Named lines use Kylie; other character names select a prepared “your hero” variation. The iPad is the sole audio output, including captions when the corresponding TV scene becomes ready, so paired screens do not echo. No ElevenLabs call occurs during demo playback. The existing live microphone transcription and WOZ preset completion remain in place.

Tap any control to unlock browser audio. Curio then speaks on the appropriate screen; repeated renders do not replay the line. Demo controls includes **Curio voice: On/Off** and **Replay Curio voice**. Playback stops when the user starts the mic, chooses Type instead, navigates, sends the character, or hides the page. Replaying uses the already decoded recording. Browser audio restrictions or load failures leave the visual flow usable. Physical iPad speaker volume and playback still need a demo rehearsal.

## Crayon image reveal

The supplied `crayon-reveal.js` animation is adapted in `src/crayon-reveal.js` and `src/story-reveal.js`. It keeps the −50° diagonal passes, 170 px spacing, 360 px band, 26 px turbulence displacement, 2,400 ms sine-eased drawing, 2,250–2,450 ms tool fade, and 2,350–2,850 ms full-image fill. The caption rises 36 px from 2,600–3,200 ms with cubic ease out. The crayon is layered above the paper edge fades. Existing images, page geometry, and progress motion remain in use.

A fresh reveal starts only after image load/decode and when the TV is visible. Hiding the TV pauses at its current time; navigation destroys the previous animation. Reduced motion displays the completed image and caption immediately. Completed restored TV reveals stay final instead of replaying.

Each story reveal has a unique ID. The paired TV reports drawing, caption, and complete phases through its existing authenticated presence endpoint. The iPad polls while waiting, starts the saved caption voiceover at the caption phase, and enables Continue only after completion. Stale IDs, unauthorized writers, and late phase downgrades are rejected or ignored. With no paired TV, the iPad uses the same 2.6/3.2-second timing locally. Refresh both iPad and TV after this update so both devices understand the new reveal phases.

Validated 32 tests, JavaScript/assets checks, frontend/backend builds, and paired browser previews showing a partial diagonal mask with hidden caption and disabled Next, followed by the complete image, caption, and enabled Next. The five existing scene images are still the Figma placeholders pending final artwork.

Publication record: saved voiceovers were published in frontend version 10 (`6840eb90539156b829b9cc77425d423035a23f5f`). The crayon reveal and completion gating are published in frontend version 11 (`725482f9d440faf5b854b703881b68b683588be0`, deployment `appgdep_6b15fd00b49c8191a3c56aa19593a0c4`) and device-sync version 3 (`40f8b269b385f50f740b308a1a767eba1c27f437`, deployment `appgdep_6b15fa6534c08191a59f239c2f98eda3`). Published paired-browser testing confirmed Next disabled during drawing, enabled after completion, caption voice playback, continuation to the next question, navigation cleanup with no remaining crayon overlay, and no console errors.

## Finished book

After the final TV scene completes, select **Open finished storybook** on the iPad. The TV shows the Figma cover, five story pages, and The End. Use the iPad’s **Open my book**, **Next page**, back button, or horizontal swipes. **Read again** returns to the cover. The iPad controls are temporary and use the existing design system.

For a quick rehearsal, open **Demo controls → Preview finished book** on the iPad. The existing paired TV follows each page. The book keeps its page and creation date after refreshing; final story illustrations can replace the temporary artwork later.

Curio automatically reads the book title, each story page, and The End using saved ElevenLabs clips on the iPad. Forward buttons and swipes unlock only when that page’s recording ends. Back remains available. **Replay voice** restarts the current recording and locks forward navigation until it finishes. If sound is blocked, muted, or fails to load, **Play voiceover** enables/retries playback; a failed or interrupted clip never unlocks the page.

The progress bar now follows four explicit question groups: **The beginning → First try → Try again → The end**. The final TV reveal marks the fourth stage complete, then **Open finished storybook** enters Book Preview. Book Preview is separate from the progress stages; there is no My book node.

## TV question answer guidance timing

The TV's “please answer using mic” text and bouncing down arrow appear together after the current question's actual saved voiceover completes. They stay hidden during loading, blocked playback, narration, replay, and the next question's entrance. When narration is explicitly muted, the guidance appears once the question text starts, since no recording will play. The paired iPad microphone continues to use its existing narration completion gate. Verified during actual paired browser playback, before and after the recording's end.

## Voice button: Hop + Sparkles

On story questions, the available mic invites input after three seconds without interaction following actual question narration completion. Its watercolor circle, mic and shadow crouch, rise 26 frame pixels, land and rebound over 520 ms, followed by rest until the next 3,000 ms loop. Three supplied-path stars peak at 400/440/480 ms and disappear by 800 ms. The Next arrow and progress bar stay fixed.

Only a visual child animates; the native 163.1 px mic hit target stays at rest, with the accessible label “Press to speak.” Touch, typing, recording, narration, overlays, navigation and backgrounding stop the cue. Repeated playback/session updates do not reset the idle clock. Reduced motion uses opacity-only stars and a lime halo, with no hop. There is no sound. The supplied spec is saved in `voice-button-hop-sparkles-spec.md`.

## iPad waiting artwork

Figma `653:4587` replaces the small monitor and disabled controls with the original cropped hand-drawn TV illustration, the current Story Path, and League Spartan Semibold 40/48 guidance. Question narration uses “Your question is coming to the TV...”; image generation uses “Your idea is coming to the TV...”; scene narration uses “Your story is coming to the TV...”. The crayon border is rendered at 1180×885, y 0, 60% opacity during waiting, with the same low placement on the answer screen. Matching existing active progress assets are reused, and the three new upcoming-node SVGs are used by compact iPad progress.

The mic, forward arrow, typing controls and transcript remain hidden during waiting. Actual question narration completion restores answer controls immediately. Image and caption completion still permit the automatic continuation while the waiting artwork stays visible; the final scene instead restores the Open finished storybook button. Blocked audio and generation errors retain their retry controls. Verified layout, artwork loading, question playback/completion, generating/answer/final controls, and controller continuation gating.

## Adventure introduction continuation

After “Great! Kylie is ready for an adventure!” finishes its actual voiceover, the iPad keeps the illustrated TV waiting screen for 800 ms, then automatically advances both devices to the first question. No Continue arrow is shown for this introduction. The character-arrival screen before story choice still waits for the iPad's Next button, as previously requested. Replay, navigation and backgrounding retain the existing cancellation rules.

## Supplied TV waiting GIFs

The iPad's question waiting state now plays the supplied `c2_text_to_question.gif` as `curio-tv-question.gif`; the image-generation state plays `c3_coloring_in.gif` as `curio-tv-image.gif` with the updated text “Your image is coming to the TV…”. Original GIFs retain their native timing and infinite loops. Their visible TV artwork stays aligned to the previous 300×282 illustration slot. Repeated session updates preserve the running image element, so the loop does not restart. Answer mode releases the GIF; the existing static illustration remains for story narration. Reduced motion uses still frames from the supplied animations.

The background brushstrokes now begin around the bottom quarter of the iPad frame, matching the supplied answer-screen reference. Waiting and answer modes use the same border geometry so it stays fixed when controls return.

Question answer controls now include a fixed “Tap to Speak” label beneath the mic. During recording it reads “Tap to finish,” then “Finishing…” while finalizing speech. A white circular keyboard button at the iPad's bottom-left replaces the Type instead text link, preserving editable typing, live answer state, and accessible labels. It hides with the answer controls during TV waiting.

## Voice and arrow entrance

At the start of a question's answer turn, the mic visual rises 300 px and settles over 620 ms; the arrow follows at +140 ms and settles at 700 ms. “Tap to Speak” fades upward at +560 ms and finishes at 940 ms. Native button hit targets stay fixed, and a tap finishes the entrance before handling the action. Keyboard, background and progress do not move. The idle hop waits until the entrance finishes, then starts after another three idle seconds. Re-rendering or replaying an already presented question does not repeat the rise. Reduced motion uses 240 ms fades with the arrow and label delayed 100/200 ms. Navigation and backgrounding cancel the motion.
