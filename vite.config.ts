import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

const SEARCH = `<meta name="claude:search" content="A recipe book and weekly meal planner that works like a phone app. Plan morning and evening dishes for each day, write recipes with a photo, ingredient amounts and numbered steps, and get one shopping list for the week. Yellow mornings, purple evenings, a bar of four tabs at the bottom." />`;

/** Writes sw.js, which keeps every built file on the phone so that the app opens without internet. */
function offline(): Plugin {
  let outDir = '';
  return {
    name: 'offline',
    apply: 'build',
    configResolved: (config) => {
      outDir = config.build.outDir;
    },
    closeBundle: {
      order: 'post',
      sequential: true,
      handler() {
        const files = readdirSync(outDir, { recursive: true, withFileTypes: true })
          .filter((f) => f.isFile() && f.name !== 'sw.js' && !f.name.endsWith('.woff'))
          .map((f) => join(f.parentPath, f.name).slice(outDir.length + 1).replaceAll('\\', '/'))
          .sort();
        const hash = createHash('sha256');
        for (const file of files) hash.update(file).update(readFileSync(join(outDir, file)));
        const source = readFileSync('src/sw.js', 'utf8')
          .replace('__VERSION__', hash.digest('hex').slice(0, 12))
          .replace('__FILES__', JSON.stringify(files));
        writeFileSync(join(outDir, 'sw.js'), source);
      },
    },
  };
}

export default defineConfig(({ mode }) => ({
  base: './',
  publicDir: mode === 'preview' ? false : 'public',
  plugins: [
    react(),
    ...(mode === 'preview'
      ? [
          {
            name: 'preview-entry',
            transformIndexHtml: {
              order: 'pre' as const,
              handler: (html: string) => html.replace(/ *<link .*\n/g, '').replace('/src/main.tsx', '/src/preview.ts').replace('</title>', `</title>\n    ${SEARCH}`),
            },
          },
          viteSingleFile(),
        ]
      : [offline()]),
  ],
}));
