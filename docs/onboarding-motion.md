# Scotch tape onboarding and Intro

Scope confirmed by the user: update the four onboarding slides and Intro only. Character reveal, naming, camera/drawing, TV character handoff, story illustrations, and book content retain their existing artwork.

The original Figma layouts are `391:3586`, `391:3606`, `391:3648`, `391:3670`, and `375:2578` in the Curio file. Static raster/SVG assets are local in `assets/figma`. Their original placement, aspect ratios, and SVG intrinsic dimensions are preserved. Figma returned no keyframe animation nodes for the section; the CSS motion is authored from the user's requested behavior.

- Slide 1: tape dispenser replaces the central mug, a clock replaces the smaller tape object, and all five objects float. The focus brackets and navigation controls remain fixed.
- Slide 2: the tape character walks in place using `assets/animations/curio-tape-walk.gif` (8 frames, 120 ms each, infinite loop). Original crayon and shadow layers remain separate and static.
- Slide 3: the question and green bubbles appear at 0, 350, 700, and 1050 ms, then float. The current Figma question reads “What if tape gets tangled?”
- Slide 4: the two halves of the original book illustration unfold around the center spine, followed by the tape illustration emerging.
- Intro: `assets/animations/curio-characters-march.gif` is the actual original uploaded GIF, downloaded through Figma `download_assets` rawImages. It has 200 frames and loops indefinitely. The normal design-context PNG would have lost its animation.

`prefers-reduced-motion` disables CSS motion and chooses still images for both GIFs through native `picture` media sources.

The TV waiting scene uses the design system Body family, League Spartan, at a TV-readable 40 px. It appears during device selection (`demo-home`), Start (`home`), all onboarding slides, and Intro. The existing five-minute logo video clock runs only while the iPad is on an onboarding slide, keeps its timing across slide changes, and stops when it leaves onboarding.

## Walking GIF asset generation

Built-in ImageGen was used to make the walk-cycle sprite sheet from the exact Figma tape-character PNG `446aa.png`; no live or billed API integration was added to the prototype. The selected transparent sheet is saved at `assets/animations/curio-tape-walk-sprite.png`. Its eight cells were assembled into the GIF with a shared 255-color palette, a reserved transparency index, disposal=2, and loop=0. Frame assembly preserves the generated artwork; it does not redraw the character.

Generation prompt:

> Use case: identity-preserve. Edit target: the attached EXACT yellow Scotch tape dispenser character from Curio. Make ONE animation sprite sheet with exactly 8 full-body walking-in-place frames arranged in a perfectly regular 4-column by 2-row grid, reading left to right, top row then bottom row. Transparent background. Canvas aspect ratio 2:1, suggested 2048x1024, each of the 8 cells square and identical. No grid lines, labels, text, numbers, shadows, other objects, or extra characters. Keep ALL of the reference's character identity: same yellow plaid dispenser body with translucent cream/brown plastic outline, circular central hole, happy closed curved eyelash eyes and triangular open smile, rosy pink hand-drawn arms and legs, cream-filled pink-outline shoes, crayon grain, exact colors and proportions. The body orientation, body drawing, face, body size, and body center must be identical across ALL eight cells; only pink arms/legs/shoes change pose in a natural looping 8-frame walk. Character stays centered in every cell, same scale, same ground line, with generous transparent padding. Feet alternate forward contact, down/passing, rear contact and passing, arms counter-swing softly. A complete seamless cycle: frames 1 and 5 opposite foot contact, frames 3 and 7 opposite passing poses; frame 8 leads smoothly into frame 1. Do not bounce or translate the entire body across the grid. Do not mirror the character or redraw the object into a different dispenser. Remove the reference's trailing speed marks from the walking frames. Keep the same friendly illustrated tape character; this is an animation asset for the existing design, not a new character design.

The first result retained a background matte, so this second built-in edit prompt produced the final transparent sheet:

> Use case: background-extraction. Edit target: this 8-frame 4-column by 2-row Scotch tape walking sprite sheet. Remove ONLY the entire off-white/gray background and haze, including all empty negative space in the tape's central holes and around the limbs. Every empty background pixel must become fully transparent alpha=0, not white, not a checkerboard pattern, not a translucent matte. Keep the exact 8 existing characters, their precise arrangement in a regular 4x2 grid, exact limb poses, identical dimensions/scale/locations, crayon textures and all yellow, cream, brown, pink pixels unchanged. Do not redraw, add, move, or recolor any character. Preserve the cream parts of the tape dispenser, the cream shoe interiors, and the cream center rings; remove background only. This will be sliced into 8 GIF frames on a cream webpage, so there must be no rectangular light background behind the characters. Output a genuine RGBA transparent PNG with all background pixels alpha=0.
