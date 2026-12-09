# iPad Character Setup Demo

Source: [Figma Screen Flow](https://www.figma.com/design/wKPbHi7pDBayw9DTtTrcrm/Sketches?node-id=388-4993).

The demo follows the section's left-to-right order. Frames with different states of the same interaction share their implementation.

| Route | Figma frame | Behavior |
| --- | --- | --- |
| `#demo-home` | `388:4288` | Choose iPad, open AI settings, or open the code-paired TV stage. |
| `#home` | `388:4267` | Start onboarding. |
| `#onboarding-find` | `391:3586` | Introduce object selection. |
| `#onboarding-draw` | `391:3606` | Introduce drawing. |
| `#onboarding-story` | `391:3648` | Introduce storytelling. |
| `#onboarding-book` | `391:3670` | Finish onboarding. |
| `#intro` | `375:2578` | Find my Character. |
| `#camera` | `375:2589` | Live rear-camera preview with manual photo selection; prepared image is an explicit fallback. |
| `#detected` | `375:2603` | Prepared-image fallback demonstrates cup selection. Live camera uses a manually selected crop. |
| `#cutout` | `375:2621` | Confirm the captured photo crop or prepared cutout, or keep looking. |
| `#draw` | `388:4315` | Draw using mouse, touch, or stylus. Next requires a stroke. |
| `#drawn` | `388:4496` | Drawing populated; a presenter can load the original Figma sample. |
| `#reveal` | `388:4797` | Reveal the character, then continue to naming automatically or by tapping the character. |
| `#name` | `388:4862` | Empty name field; Next disabled. |
| `#name-filled` | `388:4906` | Name field populated; Next enabled. Typing updates the frame state in place. |
| `#send` | `388:4946` | Swipe the character upward to move it beyond the frame; tapping the up button is an accessible alternative. |

## Demo behavior

- The 1180 × 820 composition scales uniformly to fit the viewport, preserving the original artwork geometry.
- The original Figma watercolor texture, fallback photographs, illustrations, paper shapes, pen images, and drawn SVG strokes are local assets. Real captures stay with their drawings throughout the flow.
- Drawing supports five tools and Undo/Redo. Current drawing and name survive reload within the browser session.
- A custom drawing stays on the photographed cup through reveal, naming, and handoff. The prepared styled character is used for the Figma sample flow. This UI demo does not claim to transform arbitrary drawings with AI.
- AI settings contain Demo/Live selection and provider/model text fields for the seven planned AI capabilities. They are saved on the current device. Live AI selection does not make AI API calls; no AI credentials are collected. The real camera and TV relay operate independently of those AI settings.
- The small Demo controls panel provides screen selection, the Figma sample drawing, previous/next navigation, and a confirmed restart. Restart clears the current character but retains AI settings.

## TV handoff

The upward gesture animates the whole character beyond the iPad frame. After the exit, the app dispatches a `curio:character-handoff` DOM event containing the name, source (`ipad`), sample flag, and a copy of the custom strokes.

The paired TV now receives updates through the deployed session service and animates the character entering from below. The local event remains available for later integration. See [Demo Day Setup](demo-day-setup.md) for connection instructions, camera behavior, retention, and verification limits.

Reduced-motion users receive an immediate exit instead of the movement animation. A demo completion dialog provides a way to return to the character and repeat the gesture.


## Local WOZ character styling and drawing updates

After completing the drawing, the reveal/name/send screens now use the existing Curio-style illustrated cup (`ca973.png`). The TV receives the same illustration on handoff. Raw photo/strokes remain available when returning to drawing. The replacement is scripted for the demo and does not call an image-generation API.

TV waits on the supplied “Look at your iPad!” card during reveal/naming/send until the character arrives. Crayon selection/deselection uses a subtle spring motion, and hand-drawn crayon strokes have deterministic grain; pencil remains solid. Reduced motion is supported. These updates have been verified locally and are not published, per the user's latest instruction.

### Character reveal confetti asset (local only)

The reveal now uses the supplied transparent `assets/animations/curio-confetti-burst.gif` in place of the two static confetti crops and their CSS pop animation. The full GIF surrounds the illustrated character, with the prompt above it. Decorative confetti is hidden when reduced motion is requested. The local preview server serves GIF files as `image/gif`, and the build includes the original animation. This change has not been published.

### TV reveal and swipe waiting (local only)

- On iPad character reveal, the TV matches Figma `89:2759`: bottom crayon background, illustrated cup, 24% dim overlay, and the original `693c1.svg` paper with “Look at your iPad!”. Naming still uses the existing character-free waiting screen.
- On the iPad swipe-up screen, the TV has a plain cream background with only “Waiting for [character name] to come up”. The character remains hidden while departing and enters from below when the handoff arrives.
- Verified both TV layouts through a paired local iPad preview and an actual upward swipe. These changes have not been published.

### Swipe guidance and handoff motion (local only)

The up arrow bounces and the hand demonstrates a repeating upward swipe with fading trails. During a drag, the character follows upward with a slight tilt; short or canceled gestures settle back without sending. A confirmed swipe triggers an 820 ms wind-up and accelerating exit, followed by a 1.05 s TV entrance with overshoot and a soft bounce. The arrow remains a keyboard-accessible send alternative and is disabled once sending starts. Reduced motion keeps static guidance and an immediate handoff. Browser selection is suppressed within the swipe screen. Verified a short gesture, upward swipe, TV entrance, and transition into story choice through paired local previews; physical iPad testing is still needed.

### Fixed onboarding controls

Skip, the Next arrow, and the pagination dots are in a shared layer above the sliding onboarding content. Their positions stay fixed in either swipe direction; the pagination artwork updates to the active slide. The final book introduction retains its existing call to action.

The shared onboarding controls also include a textured back arrow at the bottom left, matching the Next button. It is fixed during slides and present on all four onboarding screens. Back from the first onboarding screen returns to Start; Back from the book screen returns to the story introduction slide.


### Name confirmation and handoff update (December 2026)

Name entry now opens Figma `486:10247`: “What a nice name, [name], is it?” with Keep looking and Yes, this one! Keep looking preserves the name for editing; Yes proceeds to swipe-up. This visual confirmation does not replay the old name-entry voiceover.

The TV remains on “Waiting for [name] to come up” until the iPad departure finishes. Arrival uses Figma `548:6038`, including its original bottom celebration artwork, cup, and Curious bubble: “[name] is ready for an adventure!” The iPad uses the dimmed “Look at your TV!” popup from `548:6043`. The iPad popup has no Next button or readiness tooltip. After a 3-second arrival pause, both screens continue to story choice automatically.

While the TV plays the book creation motion, the iPad shows the same Curious popup from `548:6129`, with underlying book controls inert. The actual TV completion signal removes the popup, then existing narration completion unlocks the forward control. No book thumbnail is added to the iPad. The Figma status bar and placeholder share/navigation notes are not web UI.

Verified with paired browser previews, successful name re-edit/confirmation/manual advance, and a 1366×1024 browser viewport. Physical iPad Safari camera/microphone/audio permissions and TV network connectivity still need an on-device rehearsal.

## Drawing to hero: Glow-up Spin

The green drawing-screen Next button runs the supplied 2,680 ms transition. The real captured photo and the child's actual drawing canvas move together; the strokes glow separately before the crouch, jump, edge-on swap, landing, confetti, and new Curious bubble. Input stays locked until the transition settles. The settled reveal continues into the existing naming flow without replaying the bubble entrance.

The supplied `assets/sounds/confetti-pop.wav` is scheduled at tap + 1,835 ms at half gain. It follows the existing audio owner: paired TV/laptop, otherwise iPad. Muting, navigation, visibility loss, and session termination cancel pending effects; unlocking audio later never replays an old effect. Reduced motion keeps the glow and uses an in-place 400 ms crossfade and fading confetti. The specified kids' cheer and reference video were not provided, so neither is included. The supplied motion spec is saved alongside this document.

Verified the actual drawing-to-naming flow, paused glow/landing/reduced-motion frames, cancellation and sound timing checks. Physical iPad and HDMI audio timing still need an on-device rehearsal.

## TV idle design and range

The latest Figma `Curio / TV Idle` frame (`653:4331`) uses its two original SVG wordmark layers on cream, at the supplied 1920×1080 coordinates, with “Your story is about to start…” in Lateef Regular 56/67.2. This same TV scene persists through Start, onboarding, camera, cutout, drawing, transformation, naming, confirmation and swipe departure. The TV switches to character arrival only when the iPad reports the completed swipe. The existing muted logo video still runs every five minutes during onboarding. Pairing instructions remain available before an iPad connects.

## Unified iPad background

Every iPad screen uses the cream canvas `#FFFDF8`, including both launch screens, onboarding, character setup, story building, and book controls. The surrounding viewport uses the same cream so differing screen proportions do not leave gray bars. Paper punch holes expose that cream canvas. White interactive surfaces, illustration textures and the camera feed retain their own appearance. TV styling is unchanged.

## iPad microphone startup recovery

Mic and keyboard taps do not unlock audio playback. Local background music pauses immediately before speech recognition starts and remains paused until capture finishes; paired iPad gestures never prime local media. The button distinguishes “Starting microphone…” from the browser’s actual listening signal. One empty service end within the first 1.5 seconds retries once after 250 ms. Further empty ends, permission/network failures, manual stop, navigation and visibility changes do not restart capture. Naturally ended recognizers are detached without a redundant abort.

Synthetic recognition and music-routing regression tests cover these paths. Actual iPad Safari permissions and speech-service behavior still require a physical-device retest.
