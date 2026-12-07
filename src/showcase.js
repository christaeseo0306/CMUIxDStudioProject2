import { mountRevealPlayground } from './reveal-playground.js';
import { mountProgressPlayground } from './progress-playground.js';
import { createButton, createVoiceButton, createButtonArea, createInputField, createCuriousBubble, imageAsset } from './components.js';
const $ = selector => document.querySelector(selector);
const el = (tag, className, text) => { const e = document.createElement(tag); e.className = className; if (text) e.textContent = text; return e; };
let toastTimeout;
function notify(message) { $('#toast').textContent = message; $('#toast').setAttribute('data-visible', ''); clearTimeout(toastTimeout); toastTimeout = setTimeout(() => $('#toast').removeAttribute('data-visible'), 2200); }
async function copyColor(name, value) { try { await navigator.clipboard.writeText(value); notify(`${name} · ${value} copied`); } catch { notify(`${name} · ${value}`); } }
const palette = {
  lime: { 50: '#FAFCE8', 100: '#F2F8C6', 300: '#E3EF7A', 500: '#D6E83A', 700: '#A3B21A' },
  orange: { 50: '#FFF5E9', 100: '#FEE3C2', 300: '#FBB65E', 500: '#F7941D', 700: '#C26F0B' },
  neutral: { 0: '#FFFFFF', 50: '#FAF7F0', 100: '#F1EEE7', 200: '#E2DED6', 400: '#A8A49C', 600: '#6B6862', 900: '#111111' }
};
function swatch(name, value) { const b = el('button', 'swatch'); b.type = 'button'; b.style.background = `var(--${name.replace('/', '-')})`; b.setAttribute('aria-label', `Copy ${name}: ${value}`); b.title = value; b.addEventListener('click', () => copyColor(name, value)); return b; }
for (const [name, key, note] of [['Curio Lime', 'lime', 'Buttons, highlights, mic'], ['Curio Orange', 'orange', 'AI voice, AI questions'], ['Curio Black', 'neutral', 'Text, outlines, structure']]) {
  const value = palette[key][key === 'neutral' ? 900 : 500]; const card = el('div', 'brand-color'); card.append(swatch(`${key}/${key === 'neutral' ? 900 : 500}`, value), el('h3', '', name), el('p', '', `${value} · ${note}`)); $('#brand-colors').append(card);
}
for (const [family, values] of Object.entries(palette)) { const row = el('div', `color-scale ${family}`); for (const [level, value] of Object.entries(values)) { const chip = el('div', 'color-chip'); chip.append(swatch(`${family}/${level}`, value), el('p', '', `${family}/${level}`)); row.append(chip); } $('#color-scales').append(row); }
const semantic = [['bg/default','f7024.svg'], ['bg/paper','4cf67.svg'], ['bg/subtle','35379.svg'], ['bg/inverse','e9040.svg'], ['text/primary','784c2.svg'], ['text/secondary','a2167.svg'], ['text/on-inverse','93321.svg'], ['border/default','f0edf.svg'], ['border/subtle','0204f.svg'], ['action/primary','054dc.svg'], ['action/primary-soft','dbc49.svg'], ['accent/ai','600d8.svg'], ['accent/ai-soft','e5ed5.svg']];
for (const [name, asset] of semantic) { const chip = el('div','semantic-token'); chip.title = `--${name.replace('/', '-')}`; chip.append(imageAsset(asset,20,20), el('span','',name)); $('#semantic-tokens').append(chip); }
const types = [
  ['Display','League Spartan SemiBold · 56/64','curio-display','What does this cup love?'],
  ['Display 2','Lateef Regular · 56/67.2','curio-display-story','What does this cup love?'],
  ['Heading 1','League Spartan SemiBold · 40/48','curio-h1','Meet your cup'],
  ['Heading 2','League Spartan SemiBold · 28/36','curio-h2','Why does it have a handle?'],
  ['Heading 3','League Spartan SemiBold · 20/28','curio-h3','Coco the Cup'],
  ['Body','League Spartan Regular · 18/26','curio-body','Walk around and tap something you like!'],
  ['Body Small','League Spartan Regular · 16/22','curio-body-small','Loves warm cocoa · Scared of falling'],
  ['Caption','League Spartan Medium · 13/18','curio-caption','AI asks'],
  ['Button','League Spartan SemiBold · 20/24','curio-button-text','Create a Story']
];
for (const [name, description, className, sample] of types) { const row = el('div','type-row'); const meta = el('div','type-meta'); meta.append(el('h3','',name), el('p','',description)); row.append(meta, el('p',className,sample)); $('#type-samples').append(row); }
for (const state of ['idle','listening','loading']) { const item = createVoiceButton({ state, onClick: () => notify(`${state} voice button preview`) }); $('#voice-states').append(item.element); }
for (const nextDisabled of [false,true]) $('#button-areas').append(createButtonArea({ nextDisabled, onNext: () => notify('Next button selected'), onVoice: () => notify('Microphone preview · no audio is recorded') }));
for (const variant of ['primary','secondary']) {
  const container = variant === 'primary' ? '#button-sizes' : '#secondary-button-sizes';
  for (const size of ['small','medium','large']) $(container).append(createButton({ size, variant, onClick: () => notify(`${size[0].toUpperCase()+size.slice(1)} ${variant} Create button selected`) }));
}
$('#input-plain').append(createInputField().element);
$('#input-next').append(createInputField({ withNext:true, label:'Character name with Next', onSubmit: name => { $('#input-result').textContent = `You entered “${name}”.`; } }).element);
$('#bubble-default').append(createCuriousBubble()); $('#bubble-long').append(createCuriousBubble({ variant:'long' }));
let voiceState = 'idle';
const voice = createVoiceButton({ onClick: () => { voiceState = voiceState === 'idle' ? 'listening' : 'loading'; voice.setState(voiceState); $('#voice-status').textContent = `${voiceState === 'listening' ? 'Listening' : 'Loading'} · Visual preview only. No audio is recorded.`; if (voiceState === 'loading') setTimeout(() => { voiceState = 'idle'; voice.setState(voiceState); $('#voice-status').textContent = 'Idle · Visual preview only. No audio is recorded.'; }, 1300); } });
$('#voice-playground').append(voice.element);
// Scale the complete specimen uniformly, preserving SVG intrinsic dimensions.
// The reusable components themselves retain their original Figma sizes.
const observer = new ResizeObserver(entries => { for (const { target, contentRect } of entries) { const child = target.firstElementChild; if (!child) continue; const scale = Math.min(1, contentRect.width / child.offsetWidth); child.style.transform = `scale(${scale})`; target.style.height = `${child.offsetHeight*scale}px`; } });
document.querySelectorAll('.responsive-specimen').forEach(node => observer.observe(node));
const logo = $('.logo-fit'); new ResizeObserver(entries => { for (const { contentRect } of entries) logo.firstElementChild.style.transform = `scale(${Math.min(1,contentRect.width/505)})`; }).observe(logo);

mountProgressPlayground(document.querySelector('#progress'));

mountRevealPlayground(document.querySelector('#image-reveal'));
