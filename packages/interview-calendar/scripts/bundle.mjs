import * as esbuild from 'esbuild';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const shared = {
  entryPoints: [path.join(pkgRoot, 'src', 'index.ts')],
  bundle: true,
  platform: 'browser',
  target: 'es2020',
  minify: true,
  sourcemap: true,
  jsx: 'automatic',
  external: ['react', 'react-dom', 'react/jsx-runtime', '@mui/*', '@emotion/*', 'dayjs', 'dayjs/*'],
};

await esbuild.build({ ...shared, format: 'esm', outfile: path.join(pkgRoot, 'dist', 'index.js') });
await esbuild.build({ ...shared, format: 'cjs', outfile: path.join(pkgRoot, 'dist', 'index.cjs') });

console.log('[interview-calendar] Bundled ESM + CJS entries to dist/');
