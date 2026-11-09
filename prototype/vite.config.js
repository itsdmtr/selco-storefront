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
const fixture = (name) => JSON.parse(readFileSync(resolve(src, 'fixtures', name), 'utf8'));

// Every .html file in src/, src/components/, src/wireframes/, src/design/,
// src/site/ and src/site/product/ (one page per product) is a page.
const allPages = Object.fromEntries(
  [
    src,
    resolve(src, 'components'),
    resolve(src, 'wireframes'),
    resolve(src, 'design'),
    resolve(src, 'site'),
    resolve(src, 'site', 'product'),
  ].flatMap((dir) =>
    readdirSync(dir)
      .filter((f) => f.endsWith('.html'))
      .map((f) => {
        const file = resolve(dir, f);
        return [relative(src, file).replace(/\.html$/, ''), file];
      }),
  ),
);

// SITE_ONLY=1 (the Vercel build): only the customer journey – final designs
// and the draft pages that complete it – with no galleries, wireframes or
// review aids. Locally and in tests every page is built.
const siteOnly = process.env.SITE_ONLY === '1';
const JOURNEY = [
  'site/index',
  'site/listing',
  'design/basket',
  'design/checkout',
  'design/confirmation',
];
const inJourney = (name) => JOURNEY.includes(name) || name.startsWith('site/product/');
const pages = siteOnly
  ? Object.fromEntries(Object.entries(allPages).filter(([name]) => inJourney(name)))
  : allPages;

// Product pages: each product's content (fixtures/products.json, from
// selcobw.com) joined with its card – the first card that links to it – so
// the page shows the same name, price, rating and stock as the card.
function catalogue() {
  const { products } = fixture('products.json');
  const cards = [];
  const collect = (node) => {
    if (Array.isArray(node)) node.forEach(collect);
    else if (node && typeof node === 'object') {
      if (node.pdp) cards.push(node);
      Object.values(node).forEach(collect);
    }
  };
  collect([fixture('home.json'), fixture('plp.json')]);
  for (const card of cards) {
    const product = products[card.pdp];
    if (!product) throw new Error(`Card ${card.id} links to unknown product ${card.pdp}`);
    product.card ??= card;
  }
  return products;
}

export default defineConfig({
  root: src,
  publicDir: resolve(here, 'public'),
  envDir: here,
  plugins: [
    nunjucks({
      templatesDir: src,
      // Getters: fixtures are re-read on every render, so edits show on reload.
      context: {
        siteOnly,
        get fixtures() {
          return fixture('gallery.json');
        },
        get listing() {
          return fixture('listing.json');
        },
        get site() {
          return fixture('site.json');
        },
        get home() {
          return fixture('home.json');
        },
        // Draft pages render the prototype's one location choice (the postcode
        // modal's); the page then follows what the customer actually chose.
        get draftLocation() {
          const c = fixture('site.json').locationChoice;
          return {
            collectionBranch: c.branch,
            deliveryPostcode: c.postcode,
            deliveryBranch: c.branch,
          };
        },
        get plp() {
          return fixture('plp.json');
        },
        get catalogue() {
          return catalogue();
        },
        get basketDesign() {
          return fixture('basket-design.json');
        },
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
