# Curio design system

A dependency-free web design system and interactive iPad Character Setup demo for Curio.

## Share the prototype

Anyone with these links can open the prototype without logging in.

- [iPad prototype — start here](https://curio-design-system.zippycup4096.chatgpt.site/demo)
- [TV screen — open on the laptop connected to your TV](https://curio-design-system.zippycup4096.chatgpt.site/tv)
- [Design system and motion previews](https://curio-design-system.zippycup4096.chatgpt.site/)

To connect the two screens, open the TV link first, then select **Connect TV** on the iPad and enter the code shown on the TV.

[Story Building Demo](docs/story-building-demo.md) implements the Figma Wizard of Oz questions, live speech transcription, optional typing, big-wave setback and retry, and paired TV reveals. [Start story building directly](https://curio-design-system.zippycup4096.chatgpt.site/demo.html#story-choice).

[Open the shared design system](https://curio-design-system.zippycup4096.chatgpt.site) — public, no login required. [Try Story progress motion](https://curio-design-system.zippycup4096.chatgpt.site/#progress) with clickable stages, playback, replay, timing, and reduced-motion controls.

[Open the iPad Character Setup demo](https://curio-design-system.zippycup4096.chatgpt.site/demo.html).

[Open the paired TV stage](https://curio-design-system.zippycup4096.chatgpt.site/tv.html). See [Demo Day Setup](docs/demo-day-setup.md) for pairing the iPad with the laptop-connected TV and using the live camera.

## Demo principles

[Questioning Principles — draft v0.2](docs/questioning-principles.md) adapts the previous Little Story Lab conversation principles for Curio's two story paths, including child authorship, connected questions, uncertainty, content boundaries, answer confirmation, and the question-engine contract.

[Character Setup Demo](docs/character-setup-demo.md) maps all 16 Figma frames to the interactive flow and documents the drawing, capture, and TV handoff behavior.

[Image Generation Chat Prompt](docs/image-generation-chat-prompt.txt) is a copy-and-paste prompt for developing image principles and TV generation timing in another chat.

## Preview

Requires Node.js 20.11 or newer. No dependency installation is needed.

```sh
npm run dev
```

Open http://127.0.0.1:4173. `npm run check` checks source syntax and asset availability. The project is static and can also be served from any static host, including a repository subpath.

Open `/demo.html` for the iPad demo. The AI settings popup is on the first screen. Demo controls in the lower left allow direct screen access and loading the Figma sample drawing.

`npm run build` creates a self-contained static site in `dist/`. The Sites hosting manifest in `.openai/hosting.json` identifies the team's shared deployment; GitHub remains the source repository.

The shared site is a published snapshot. Pushing to GitHub alone does not update it; publish a new Sites version after changes are ready.

## Reuse

- `src/story-progress.js` and `src/story-progress.css`: shared iPad story progress component; `src/progress-playground.js` adds Design System motion controls.
- `src/tokens.css`: original color scales, semantic aliases, typography, radii, spacing, and shadows.
- `src/components.css`: styles at the original Figma component sizes.
- `src/components.js`: DOM component factories: `createButton`, `createVoiceButton`, `createButtonArea`, `createInputField`, and `createCuriousBubble`.
- `src/showcase.*`: the reference page only; these are not application screen styles.
- `src/demo.*`: the iPad flow, drawing canvas, naming, settings popup, and swipe handoff.
- `src/camera.js`: real rear-camera capture and lifecycle.
- `src/tv.*` and `src/session-client.js`: the TV stage and token-paired updates across devices.
- `sync-server/`: separately deployed session relay, with scoped read/write tokens and R2 storage.
- `src/figma-assets.js`: intrinsic dimensions used to preserve original SVG geometry.
- `assets/figma`: downloaded original SVGs and the original watercolor button image. No temporary Figma URLs are used at runtime.
- `assets/fonts`: self-hosted League Spartan Regular/Medium/SemiBold and Lateef Regular.

```js
import { createButton, createInputField } from './src/components.js';

document.querySelector('#controls').append(
  createButton({ size: 'medium', label: 'Create', onClick: () => {} })
);
const field = createInputField({ withNext: true, onSubmit: name => console.log(name) });
document.querySelector('#controls').append(field.element);

document.querySelector('#controls').append(
  createButton({ variant: 'secondary', size: 'medium', label: 'Create', onClick: () => {} })
);
```

## Design source and decisions

[Figma design-system section](https://www.figma.com/design/wKPbHi7pDBayw9DTtTrcrm/Sketches?node-id=370-2318), inspected December 5, 2026.

The watercolor texture (`8d312.png`) is the actual button background image, not a CSS gradient. Create buttons preserve Figma's rotated image geometry and size-specific crop. Voice buttons use the same original source image with the circular image fill from the design. SVG dimensions and their built-in shadows are preserved; the showcase uniformly scales whole specimens on narrow viewports.

`createButton` supports `variant: 'primary' | 'secondary'` (default: primary) in small, medium, and large sizes. Secondary buttons follow the updated Figma variants: white fill, black label, the same pill shape and shadow, and no texture image. Figma's secondary Size5, Size6, and Size4 correspond to small (220px), medium (320px), and large (400px); all are 96px tall.

The Figma description says League Spartan for all type, but Display 2, the input fields, and Curious bubbles actually use Lateef Regular. The implementation preserves the applied fonts and labels Display 2 accordingly. The actual Create button label is League Spartan Regular 42/50.4, while the foundations' Button typography token is SemiBold 20/24; both are preserved in their respective samples.

Voice interactions in the design-system page are visual state previews only. The separate iPad demo includes a real camera with manual cropping, local drawing and naming, animated onboarding and confetti, and a code-paired TV handoff. AI recognition, background removal, styling, and story generation are not connected yet. The story voice button uses the browser’s English speech recognition service and shows interim words while speaking. Type instead provides keyboard input. Curio does not save audio files; browser speech services may process audio externally.

The listening state uses larger, higher-contrast ring pulses and a clear listening outline. The animation stops on state changes and stays static when reduced motion is preferred.

The loading state animates the three original dot assets with a left-to-right stagger, fading and gently lifting each dot in a 1.2-second loop. It stops when loading ends and stays static when reduced motion is preferred.

Fonts: League Spartan and Lateef are distributed under the SIL Open Font License; license texts are included in `assets/fonts`.
