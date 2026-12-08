# TV book reveal: Shadow Drop

The first Book Preview now opens with the attached `book-reveal-motion-spec.md` and `book-reveal-reference.html` sequence. The 1920×1080 stage scales through the existing TV viewport. Use **Demo controls → Preview finished book** on the paired iPad to replay it.

- 600 ms: completed story path and last scene exit.
- 1050 ms: shadow warning, including the hesitation.
- 1950 ms: 460 ms fall; 2410 ms: landing, one squash/rebound, dust, screen shake, corner confetti and edge sparkles.
- 3310 ms: congratulations; 5410 ms: exit; 5670 ms: title stamp; 5970 ms: title confetti.
- 6470 ms: iPad hint; 6970 ms: reveal complete. The hint arrow continues bobbing.

`createBookReveal(frame, { previous, title, characterName, coverSrc, cover, onDone, onSound, calm })` exposes `play()`, `replay()`, `settle()`, `finished`, and `destroy()`. Cancellation settles pending playback as `false`, cancels Web Animations, clears all beat timers, stops particle animation frames, and removes effect elements. `settle()` restores a completed cover without replaying the animation or sound hooks, including after TV reload.

The app uses its existing real cover artwork (`ca848.png`) and original Figma spine/page-edge assets together as one object. The character never animates independently. A supplied `coverSrc` can replace that composition. The title stays live text. Crimson Pro and Nunito are stored locally with their SIL Open Font License files.

Five sound hooks are exposed at the supplied beats: `whoosh-rise`, `thud`, `fanfare`, `pop`, `stamp`. `thud` and `fanfare` fire together. Callers can pass `onSound`; the frame also emits a bubbling `reveal-sound` CustomEvent with the name as `detail`. New effect audio files are not included. Existing saved Curio narration stays on the iPad.

A fresh `story.revealId` identifies the book entrance through the existing paired-device completion channel. The iPad waits for TV completion, then reads the cover title; opening page 1 still requires actual narration completion. Page turning and back navigation retain their existing behavior. Without a paired TV the iPad uses the same duration locally. Reduced motion fades the book for 500 ms and the title at 600–1000 ms, with no particles, dust, shake, or sound hooks.

## Integration choices and reference limits

- The current four-stage progress component and wording are retained; its existing 800 px layout is reused instead of the reference's simplified 638 px placeholder.
- The existing Figma cover layers are fitted together within the 1390×755 motion box because no new flattened Group 20 export was attached. Aspect ratios and artwork remain intact.
- Background uses the existing `image 120` asset at its Figma opacity over `#FFFCF4`; the paper uses the supplied reference clip path.
- Particle velocities and tumbling follow the reference at a fixed 60 Hz simulation rate. The reference allows up to 520 frames per particle and adds a title burst 3560 ms after landing; that conflicts with the prose checklist's request for all confetti to disappear within about four seconds of landing. This implementation preserves the reference's particle physics and lifetime instead of abruptly cutting the title burst.
- Actual demo hardware performance has not been benchmarked; browser playback was checked on the connected laptop preview.

## Validation

Run `npm run check`, `npm test`, and `npm run build`. `tests/book-reveal.test.mjs` checks beat timing, replay/cancellation, reduced motion, and paired reveal IDs. For manual DOM/effect checks, open `/tests/browser/book-reveal.html` locally. That fixture is excluded from the published build.


## Reader transition, narration, and supplied artwork update

The initial reveal now holds its congratulations card for 6.2 seconds (at 3.31–9.51 seconds). Two additional cached ElevenLabs recordings read the congratulations line, with a neutral character-name variant. The iPad starts this clip from the TV’s actual caption-phase signal; after the reveal finishes, the cover-title voiceover continues and its normal reading gate unlocks the forward button. Total normal reveal time is 11.07 seconds; reduced motion remains one second.

Opening a cover first measures its rendered sheet geometry, resizes the existing visible cover and title to the body-page geometry over 460 ms, and only starts the 720 ms flip when that resize animation finishes. Destroying the transition cancels pending work. Reader covers no longer include the story progress bar, including when navigating backward.

The supplied cover is `bookcover1.png`; pages use `Kylie1.png`, `Kylie2.png`, `Kylie3png.png`, `Kylie4.png`, and `Kylie5.png` in filename order. Full images retain their aspect ratios. TV generation reveals use the matching artwork, including the wave/setback image during the existing wave narration. This adds no new paired-screen states or backend deployment requirement.

The supplied arrival-success GIF plays once at the completed iPad handoff and then uses its final frame. Reduced motion starts with the final frame. Curious and orange question bubbles use a 560 ms pop with a small overshoot; unchanged bubbles do not restart when speech state re-renders a screen.
