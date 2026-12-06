import { readdir, readFile, stat } from 'node:fs/promises';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
const root = resolve(import.meta.dirname,'..');
const files = await readdir(resolve(root,'assets/figma'));
for (const name of files) { if (!(await stat(resolve(root,'assets/figma',name))).size) throw Error(`Empty asset: ${name}`); }
for (const name of ['lateef-regular.ttf','league-spartan-regular.ttf','league-spartan-medium.ttf','league-spartan-semibold.ttf']) { if (!(await stat(resolve(root,'assets/fonts',name))).size) throw Error(`Empty font: ${name}`); }
for (const name of ['components.js','showcase.js','demo.js','figma-assets.js','camera.js','session-client.js','runtime-config.js','tv.js','story-flow.js','story-controller.js','story-ui.js','speech-recognition.js','story-progress.js','progress-playground.js','crayon-brush.js']) { const p=resolve(root,'src',name); const result=spawnSync(process.execPath,['--check',p],{encoding:'utf8'}); if(result.status) throw Error(result.stderr); const content=await readFile(p,'utf8'); if(content.includes('https://www.figma.com/api/mcp/asset')) throw Error('Temporary asset URL in runtime code'); for(const match of content.matchAll(/['"]([a-z0-9]+\.(?:svg|png))['"]/g)) { if(!files.includes(match[1])) throw Error(`Missing asset: ${match[1]}`); } }
console.log(`Checked JavaScript syntax, ${files.length} non-empty Figma assets, local font files, and runtime asset references.`);
