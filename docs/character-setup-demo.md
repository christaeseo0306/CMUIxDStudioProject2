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
