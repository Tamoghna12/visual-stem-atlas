import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const cacheDir = path.resolve('node_modules', '.cache');
fs.mkdirSync(cacheDir, { recursive: true });
const outFile = path.join(cacheDir, 'stem-lab-bench.mjs');

await build({
  entryPoints: ['src/bench/cli.ts'],
  outfile: outFile,
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  external: ['three'],
  sourcemap: false,
  logLevel: 'warning',
});

await import(pathToFileURL(outFile).href);
