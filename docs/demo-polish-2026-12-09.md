# Demo interaction updates — December 9, 2026

- Returning to the cover shrinks the visible page to cover dimensions over 460 ms, then closes the cover over 720 ms. Leaving interrupts both phases; reduced motion settles immediately.
- The pencil-shaped tool is an eraser with a 28 px tip. Erasing changes drawing transparency, including the prepared sample, while retaining the photo underneath. Undo/Redo, drawing after erasing, reload, and exported character artwork reuse the same stroke history.
- A successful final spoken answer continues to the final scene without a confirmation-arrow tap. Typing finishes with Enter/Done or leaving the field. Errors and silence do not submit an answer. Once the final scene and its narration finish, the book creation transition starts automatically after the existing 800 ms reading pause. The ready cover retains the existing Open my book action.
- Name confirmation reads “What a nice name, Kylie! Is that right?” with a saved neutral variant for other names. It follows the existing iPad/TV audio routing and mute setting.
- TV character arrival plays the existing confetti-pop.wav once, at half gain, at the first touchdown (756 ms after the actual entrance animation starts). Reduced motion plays it immediately because there is no flight. Repeated snapshots, later sound activation, mute, hidden tabs, and navigation cannot replay the old effect. The drawing transformation keeps its original 1,835 ms sound beat.

Verification: 99 automated tests; real canvas pixel checks for erase/undo/redo/redraw; drawing-screen erasing; book shrink/close/cancellation in browser; final typed answer through automatic book creation; confirmation cue and saved audio loading. Physical iPad and HDMI output still require a device rehearsal.

The supplied children’s Yay clip (`assets/sounds/book-landing-yay.mp3`) starts on the book creation timeline’s landing beat at 2,410 ms. It plays on the TV when paired, or locally when unpaired, using the existing audio activation and mute rules. It does not replay on ordinary cover returns or on a settled/refresh-restored reveal. Reduced motion has no falling/landing beat and no cheer.
