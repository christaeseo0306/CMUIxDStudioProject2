# Curio design system

A dependency-free web reference and reusable components for the Curio prototype. This stage implements the design system only; application screens will be supplied separately.

[Open the shared design system](https://curio-design-system.zippycup4096.chatgpt.site) — public, no login required.

## Demo principles

[Questioning Principles — draft v0.1](docs/questioning-principles.md) defines child authorship, contextual questions, answer confirmation, stage completion, and the question-engine contract for both story-building paths.

## Preview

Requires Node.js 20.11 or newer. No dependency installation is needed.

```sh
npm run dev
```

Open http://127.0.0.1:4173. `npm run check` checks source syntax and asset availability. The project is static and can also be served from any static host, including a repository subpath.

`npm run build` creates a self-contained static site in `dist/`. The Sites hosting manifest in `.openai/hosting.json` identifies the team's shared deployment; GitHub remains the source repository.

The shared site is a published snapshot. Pushing to GitHub alone does not update it; publish a new Sites version after changes are ready.

## Reuse

- `src/tokens.css`: original color scales, semantic aliases, typography, radii, spacing, and shadows.
- `src/components.css`: styles at the original Figma component sizes.
- `src/components.js`: DOM component factories: `createButton`, `createVoiceButton`, `createButtonArea`, `createInputField`, and `createCuriousBubble`.
- `src/showcase.*`: the reference page only; these are not application screen styles.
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

Voice interactions are visual state previews only. No microphone, AI service, story generation, or personal-data collection is enabled. The component page allows color copying, text input, Next validation, and previewing voice states. No application flow or screens are implemented.

The listening state animates the two original ring assets as staggered outward pulses. The animation stops on state changes and stays static when reduced motion is preferred.

The loading state animates the three original dot assets with a left-to-right stagger, fading and gently lifting each dot in a 1.2-second loop. It stops when loading ends and stays static when reduced motion is preferred.

Fonts: League Spartan and Lateef are distributed under the SIL Open Font License; license texts are included in `assets/fonts`.
