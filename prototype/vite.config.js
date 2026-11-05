import { readdirSync, readFileSync } from 'node:fs';
import { resolve, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';
import { formatDate, formatPrice } from './src/lib/format.ts';
import { addVat } from './src/lib/vat.ts';
import { nunjucks } from './vite-plugin-nunjucks.js';
import { hardReload } from './vite-plugin-hard-reload.js';

const here = dirname(fileURLToPath(import.meta.url));
const src = resolve(here, 'src');

// Every .html file in src/, src/components/, src/wireframes/, src/design/ and src/site/ is a page.
const pages = Object.fromEntries(
  [
    src,
    resolve(src, 'components'),
    resolve(src, 'wireframes'),
    resolve(src, 'design'),
    resolve(src, 'site'),
  ].flatMap((dir) =>
    readdirSync(dir)
      .filter((f) => f.endsWith('.html'))
      .map((f) => {
        const file = resolve(dir, f);
        return [relative(src, file).replace(/\.html$/, ''), file];
      }),
  ),
);

export default defineConfig({
  root: src,
  publicDir: resolve(here, 'public'),
  envDir: here,
  plugins: [
    nunjucks({
      templatesDir: src,
      context: {
        fixtures: JSON.parse(readFileSync(resolve(src, 'fixtures/gallery.json'), 'utf8')),
        listing: JSON.parse(readFileSync(resolve(src, 'fixtures/listing.json'), 'utf8')),
        site: JSON.parse(readFileSync(resolve(src, 'fixtures/site.json'), 'utf8')),
        home: JSON.parse(readFileSync(resolve(src, 'fixtures/home.json'), 'utf8')),
        basketDesign: JSON.parse(readFileSync(resolve(src, 'fixtures/basket-design.json'), 'utf8')),
      },
      // Same helpers the JS uses, so templates never format prices by hand.
      filters: {
        gbp: formatPrice,
        incVat: addVat,
        ukDate: formatDate,
        basketTotalExVat: (groups) =>
          groups.flatMap((g) => g.lines).reduce((sum, l) => sum + l.exVat * l.qty, 0),
      },
    }),
    tailwindcss(),
    hardReload(),
  ],
  server: { port: 5173, strictPort: true },
  preview: { port: 4173, strictPort: true },
  build: {
    outDir: resolve(here, 'dist'),
    emptyOutDir: true,
    rollupOptions: { input: pages },
  },
});
