import { cp, mkdir, rm } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const output = resolve(root, 'dist');
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
for (const entry of ['index.html', 'demo.html', 'tv.html', 'src', 'assets']) {
  await cp(resolve(root, entry), resolve(output, entry), { recursive: true });
}
console.log('Built Curio design system and iPad demo in dist/');
