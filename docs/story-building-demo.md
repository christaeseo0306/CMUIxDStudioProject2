# Story building demo

Source: [Wizard of Oz flow, section 85:1684](https://www.figma.com/design/gNYR0HGCtsNLJgdDek1NA9/?node-id=85-1684).

Open the iPad at `/demo.html#story-choice` to start directly, or finish character setup and swipe the character to the TV. The handoff now continues into story building. The character name is carried into the prompts, scripted answers, and captions. Existing TV pairing remains active.

On the TV laptop open `/tv.html`. Enter its code under **Connect TV** on the iPad. The same token-paired relay carries story state as well as the character. Audience and session expiration are unchanged.

## Running the Wizard of Oz demo

1. Choose **Give me an idea!**. The other path shows Figma's unavailable message; tap the paper to dismiss it.
2. Continue from the adventure introduction.
3. Tap the microphone. Listening pulses for 1.8 seconds, then loading dots appear for 0.45 seconds and the scripted Figma answer is shown. Tapping the listening microphone again finishes early. No audio is recorded or sent, and no AI API is invoked.
4. Tap the arrow to confirm each answer. Blank answers cannot advance.
5. At each image reveal, the iPad directs attention to the TV. After two seconds, the TV shows the next caption and scene. It stays visible until the iPad's **Continue on iPad** arrow is tapped.
6. Follow the big-wave setback, retry by reaching out, and safe return home. The ending stays on the TV.

**Demo controls** contains a screen selector, Previous/Next, **Start story building**, **Use Figma scripted answer**, and **Reveal TV scene now**. These allow the facilitator to rehearse, skip listening, or reveal early. Going back cancels pending timers and restores the preceding TV scene. Reloading the current story URL retains answers and a completed reveal.

## Screen and reaction mapping

| iPad step | Reaction on TV |
| --- | --- |
| Path selection, introduction, what does Kylie see, why is her friend there | Character backdrop with “Look at your iPad!” |
| Confirm why answer | Reveal What if scene and two-line caption |
| What does Kylie do, how does she travel | Keep prior scene beneath “Answer questions on your iPad!” |
| Confirm sponge boat answer | Reveal Try scene and sponge caption |
| Uh-oh, big wave | Keep prior scene while the facilitator advances the scripted narration |
| Advance big wave narration | Reveal faded setback scene with “But Kylie’s first try didn’t work.” |
| What would Kylie do differently | Keep setback under the iPad guidance overlay |
| Confirm reaching answer | Reveal retry scene and reaching caption |
| What happens after saving her | Keep retry scene under the guidance overlay |
| Confirm safe return | Reveal final caption and mark The end as the current stage |

The retry deliberately returns progress to **Try**, then the ending moves to **The end**. My book remains a future stage because no book screen is included in this Figma section.

## Images and later API integration

All five scenes currently reference the same `52892.png`, exactly as the supplied Figma uses its temporary illustration. No new story images were generated. Replace each `storyScenes[].image` in `src/story-flow.js` with its final local asset when available. Prompts, answers, captions, frame IDs, and progress stages are in the same script. The first question's grammar and the “happened” typo were corrected without changing the story facts.

`StoryController` owns input and reveal timing; `story-ui.js` renders the two devices; `DeviceSession` transports the state. A future speech or generation integration should replace the simulated completion callbacks while retaining explicit confirmation and reveal boundaries.

Validation covers the entire scripted route, answer/reveal gates, retry progress, back navigation, stale timer cancellation, reload, all story snapshots through the relay, and rejection of malformed story data. Physical iPad Safari and the venue's TV/network still need a hardware rehearsal.
