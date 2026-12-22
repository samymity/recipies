import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

const SEARCH = `<meta name="claude:search" content="A recipe book and weekly meal planner that works like a phone app. Plan morning and evening dishes for each day, write recipes with a photo, ingredient amounts and numbered steps, and get one shopping list for the week. Yellow mornings, purple evenings, a bar of four tabs at the bottom." />`;

export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [
    react(),
    ...(mode === 'preview'
      ? [
          {
            name: 'preview-entry',
            transformIndexHtml: {
              order: 'pre' as const,
              handler: (html: string) => html.replace('/src/main.tsx', '/src/preview.ts').replace('</title>', `</title>\n    ${SEARCH}`),
            },
          },
          viteSingleFile(),
        ]
      : []),
  ],
}));
