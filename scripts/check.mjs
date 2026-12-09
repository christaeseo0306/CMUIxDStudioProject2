import { readdir, readFile, stat } from 'node:fs/promises';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
const root = resolve(import.meta.dirname,'..');
if (!(await stat(resolve(root,'assets/icons/monitor.svg'))).size) throw Error('Missing TV monitor icon');
const files = await readdir(resolve(root,'assets/figma'));
for (const name of files) { if (!(await stat(resolve(root,'assets/figma',name))).size) throw Error(`Empty asset: ${name}`); }
for (const name of ['lateef-regular.ttf','league-spartan-regular.ttf','league-spartan-medium.ttf','league-spartan-semibold.ttf','crimson-pro-variable.ttf','nunito-variable.ttf']) { if (!(await stat(resolve(root,'assets/fonts',name))).size) throw Error(`Empty font: ${name}`); }
for (const name of ['components.js','showcase.js','demo.js','figma-assets.js','camera.js','session-client.js','runtime-config.js','tv.js','onboarding-video.js','onboarding-art.js','story-flow.js','book-flow.js','book-ui.js','book-reveal.js','story-controller.js','story-ui.js','story-presentation.js','speech-recognition.js','story-progress.js','progress-playground.js','reveal-playground.js','crayon-brush.js','voiceover-player.js','routed-voiceover.js','background-music.js','bubble-motion.js','voiceover-script.js','voiceover-assets.js','crayon-reveal.js','story-reveal.js','scene-reveal-motion.js','story-scene-motion.js','glow-up-spin.js','glow-up-sound.js','voice-button-prompt.js','tv-setup-state.js','voice-controls-entrance.js']) { const p=resolve(root,'src',name); const result=spawnSync(process.execPath,['--check',p],{encoding:'utf8'}); if(result.status) throw Error(result.stderr); const content=await readFile(p,'utf8'); if(content.includes('https://www.figma.com/api/mcp/asset')) throw Error('Temporary asset URL in runtime code'); for(const match of content.matchAll(/['"]([a-z0-9]+\.(?:svg|png))['"]/g)) { if(!files.includes(match[1])) throw Error(`Missing asset: ${match[1]}`); } }
if (!(await stat(resolve(root,'assets/animations/curio-confetti-burst.gif'))).size) throw Error('Missing confetti animation');
for (const file of ['curio-tape-walk.gif','curio-characters-march.gif','curio-characters-march-still.png']) if (!(await stat(resolve(root,'assets/animations',file))).size) throw Error(`Missing onboarding animation: ${file}`);
for (const file of ['curio-question-book.gif','curio-question-book-still.png','curio-sailboat-cloud.gif','curio-sailboat-cloud-still.png','curio-draw-on-burst-with-pop.gif','curio-draw-on-burst-with-pop-still.png']) if (!(await stat(resolve(root,'assets/animations',file))).size) throw Error(`Missing supplied animation: ${file}`);
if (!(await stat(resolve(root,'assets/animations/curio-logo.mp4'))).size) throw Error('Missing onboarding logo video');
console.log(`Checked JavaScript syntax, ${files.length} non-empty Figma assets, local font files, and runtime asset references.`);

const {voiceoverVariants}=await import('../src/voiceover-script.js');
const {voiceoverAssets}=await import('../src/voiceover-assets.js');
for(const line of voiceoverVariants()){const clip=voiceoverAssets.clips[line.id];if(!clip||clip.text!==line.text||!(await stat(resolve(root,'assets/voiceover',clip.file))).size)throw Error(`Missing or outdated voiceover: ${line.id}`);}
console.log(`Checked ${Object.keys(voiceoverAssets.clips).length} saved voiceover clips.`);

if (!(await stat(resolve(root,'assets/music/curio-story-playground.mp3'))).size) throw Error('Missing background music');

if (!(await stat(resolve(root,'assets/music/curio-story-option-2.mp3'))).size) throw Error('Missing story background music');

if (!(await stat(resolve(root,'assets/sounds/confetti-pop.wav'))).size) throw Error('Missing supplied transformation sound');

for(const name of ['curio-tv-question','curio-tv-image'])for(const ext of ['.gif','-still.png'])if(!(await stat(resolve(root,'assets/animations',name+ext))).size)throw Error(`Missing waiting animation: ${name+ext}`);

if(!(await stat(resolve(root,'assets/icons/keyboard.svg'))).size)throw Error('Missing answer keyboard icon');

if(!(await stat(resolve(root,'assets/sounds/book-landing-yay.mp3'))).size)throw Error('Missing supplied book landing cheer');
