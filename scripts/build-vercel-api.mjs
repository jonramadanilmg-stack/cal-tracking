import fs from 'node:fs';
import path from 'node:path';
import { build } from 'esbuild';

const rootDir = process.cwd();

const endpoints = [
  {
    entry: path.join(rootDir, 'server/vercel/health.ts'),
    outfile: path.join(rootDir, 'api/health.mjs'),
  },
  {
    entry: path.join(rootDir, 'server/vercel/coach.ts'),
    outfile: path.join(rootDir, 'api/coach.mjs'),
  },
  {
    entry: path.join(rootDir, 'server/vercel/coach-compact.ts'),
    outfile: path.join(rootDir, 'api/coach/compact.mjs'),
  },
  {
    entry: path.join(rootDir, 'server/vercel/analyze-meal.ts'),
    outfile: path.join(rootDir, 'api/analyze-meal.mjs'),
  },
  {
    entry: path.join(rootDir, 'server/vercel/analyze-meal-job.ts'),
    outfile: path.join(rootDir, 'api/analyze-meal-job.mjs'),
  },
];

async function run() {
  for (const endpoint of endpoints) {
    fs.mkdirSync(path.dirname(endpoint.outfile), { recursive: true });
    await build({
      entryPoints: [endpoint.entry],
      outfile: endpoint.outfile,
      bundle: true,
      platform: 'node',
      format: 'esm',
      target: 'node20',
      sourcemap: false,
      minify: false,
    });
    console.log(`Built self-contained Vercel ESM endpoint: ${path.relative(rootDir, endpoint.outfile)}`);
  }

  const serverOutfile = path.join(rootDir, 'dist-server/server.mjs');
  fs.mkdirSync(path.dirname(serverOutfile), { recursive: true });
  await build({
    entryPoints: [path.join(rootDir, 'server.ts')],
    outfile: serverOutfile,
    bundle: true,
    platform: 'node',
    format: 'esm',
    target: 'node20',
    packages: 'external',
    sourcemap: false,
    minify: false,
  });
  console.log(`Built persistent Railway server bundle: ${path.relative(rootDir, serverOutfile)}`);
}

run().catch((err) => {
  console.error('Failed to build Vercel API endpoints:', err);
  process.exit(1);
});
