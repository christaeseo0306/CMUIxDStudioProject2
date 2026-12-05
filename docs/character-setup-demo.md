# iPad Character Setup Demo

Source: [Figma Screen Flow](https://www.figma.com/design/wKPbHi7pDBayw9DTtTrcrm/Sketches?node-id=388-4993).

The demo follows the section's left-to-right order. Frames with different states of the same interaction share their implementation.

| Route | Figma frame | Behavior |
| --- | --- | --- |
| `#demo-home` | `388:4288` | Choose iPad; open the AI settings popup. TV shows a notice because pairing is deferred. |
| `#home` | `388:4267` | Start onboarding. |
| `#onboarding-find` | `391:3586` | Introduce object selection. |
| `#onboarding-draw` | `391:3606` | Introduce drawing. |
| `#onboarding-story` | `391:3648` | Introduce storytelling. |
| `#onboarding-book` | `391:3670` | Finish onboarding. |
| `#intro` | `375:2578` | Find my Character. |
| `#camera` | `375:2589` | Prepared camera image; simulated detection after a short delay. |
| `#detected` | `375:2603` | Select the outlined cup to enable capture. |
| `#cutout` | `375:2621` | Confirm the prepared cutout or keep looking. |
| `#draw` | `388:4315` | Draw using mouse, touch, or stylus. Next requires a stroke. |
| `#drawn` | `388:4496` | Drawing populated; a presenter can load the original Figma sample. |
| `#reveal` | `388:4797` | Reveal the character, then continue to naming automatically or by tapping the character. |
| `#name` | `388:4862` | Empty name field; Next disabled. |
| `#name-filled` | `388:4906` | Name field populated; Next enabled. Typing updates the frame state in place. |
| `#send` | `388:4946` | Swipe the character upward to move it beyond the frame; tapping the up button is an accessible alternative. |

## Demo behavior

- The 1180 × 820 composition scales uniformly to fit the viewport, preserving the original artwork geometry.
- The original Figma watercolor texture, photographs, illustrations, paper shapes, pen images, and drawn SVG strokes are local assets.
- Drawing supports five tools and Undo/Redo. Current drawing and name survive reload within the browser session.
- A custom drawing stays on the photographed cup through reveal, naming, and handoff. The prepared styled character is used for the Figma sample flow. This UI demo does not claim to transform arbitrary drawings with AI.
- AI settings contain Demo/Live selection and provider/model text fields for the seven planned capabilities. They are saved on the current device. Live selection does not make API calls; no API credentials are collected.
- The small Demo controls panel provides screen selection, the Figma sample drawing, previous/next navigation, and a confirmed restart. Restart clears the current character but retains AI settings.

## Future TV handoff

The upward gesture animates the whole character beyond the iPad frame. After the exit, the app dispatches a `curio:character-handoff` DOM event containing the name, source (`ipad`), sample flag, and a copy of the custom strokes.

This is a local integration point. Future device synchronization can forward that payload to a TV view and trigger an entrance from below its frame. This version does not create a TV screen or claim a device connection.

Reduced-motion users receive an immediate exit instead of the movement animation. A demo completion dialog provides a way to return to the character and repeat the gesture.
