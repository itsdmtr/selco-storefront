import { readdirSync, readFileSync } from 'node:fs';
import { resolve, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';
import { formatDate, formatPrice } from './src/lib/format.ts';
import { addVat } from './src/lib/vat.ts';
import { sizeOptions } from './src/lib/door-builder/rules.ts';
import { nunjucks } from './vite-plugin-nunjucks.js';
import { hardReload } from './vite-plugin-hard-reload.js';

const here = dirname(fileURLToPath(import.meta.url));
const src = resolve(here, 'src');
const fixture = (name) => JSON.parse(readFileSync(resolve(src, 'fixtures', name), 'utf8'));

// Every .html file in src/, src/components/, src/wireframes/, src/design/,
// src/site/, src/site/product/ (one page per product) and src/site/doors/
// (one page per door builder door) is a page.
const allPages = Object.fromEntries(
  [
    src,
    resolve(src, 'components'),
    resolve(src, 'wireframes'),
    resolve(src, 'design'),
    resolve(src, 'site'),
    resolve(src, 'site', 'product'),
    resolve(src, 'site', 'doors'),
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
  // Door builder concept: linked from the Doors menu, so it ships with the
  // journey – with its doors listing and door pages (site/doors/*).
  'site/door-builder',
  'site/doors',
];
const inJourney = (name) =>
  JOURNEY.includes(name) || name.startsWith('site/product/') || name.startsWith('site/doors/');
const pages = siteOnly
  ? Object.fromEntries(Object.entries(allPages).filter(([name]) => inJourney(name)))
  : allPages;

// Basket details for a product card (js/basket-store.js): what a line needs
// when the card – or the "Added to basket" panel – adds it. Stock null = no
// limit; unit price per method, ex. VAT.
const BUYABLE = ['in_stock', 'low', 'always_available'];
function basketItem(card, product) {
  const method = (m) => {
    const s = card[m];
    const can = card.price.status === 'available' && BUYABLE.includes(s.status);
    return {
      can,
      exVat:
        card.price.status === 'available' ? (card.price.byMethod?.[m] ?? card.price.exVat) : null,
      stock: !can ? 0 : s.status === 'always_available' || s.qty == null ? null : s.qty,
    };
  };
  return {
    productId: card.pdp ?? card.id,
    sku: card.sku,
    name: card.name,
    // A full path (the doors pages' photos), or a products/ image name.
    img: card.img?.startsWith('/')
      ? card.img
      : card.img
        ? `/site/img/products/${card.img}.jpg`
        : null,
    href: card.href ?? (card.pdp ? `/site/product/${card.pdp}.html` : '/site/listing.html'),
    uom: product?.uom ?? 'each',
    category: product?.breadcrumb?.at(-1) ?? null,
    collection: method('collection'),
    delivery: method('delivery'),
  };
}

// Every card in a fixture (anything with a price and both methods) gets
// card.item; cards that link to a product page take its unit of measure.
function withItems(data) {
  const { products } = fixture('products.json');
  const walk = (node) => {
    if (Array.isArray(node)) node.forEach(walk);
    else if (node && typeof node === 'object') {
      if (node.sku && node.price && node.collection && node.delivery)
        node.item = basketItem(node, products[node.pdp]);
      Object.values(node).forEach(walk);
    }
  };
  walk(data);
  return data;
}

// Products the "Added to basket" panel can suggest: every card with a
// product page, once.
function productPool() {
  const seen = new Map();
  const walk = (node) => {
    if (Array.isArray(node)) node.forEach(walk);
    else if (node && typeof node === 'object') {
      if (node.pdp && node.item && !seen.has(node.pdp)) seen.set(node.pdp, node.item);
      Object.values(node).forEach(walk);
    }
  };
  walk([withItems(fixture('home.json')), withItems(fixture('plp.json'))]);
  return [...seen.values()];
}

// Product pages: each product's content (fixtures/products.json, from
// selcobw.com) joined with its card – the first card that links to it – so
// the page shows the same name, price, rating and stock as the card.
// product.branches: the collection branch pop-up's list, with stock.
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
  collect([withItems(fixture('home.json')), withItems(fixture('plp.json'))]);
  for (const card of cards) {
    const product = products[card.pdp];
    if (!product) throw new Error(`Card ${card.id} links to unknown product ${card.pdp}`);
    product.card ??= card;
  }
  // Collection stock at the branches near the prototype's postcode
  // (fixtures/branches.json): the first is the product's own.
  const { branches } = fixture('branches.json');
  for (const product of Object.values(products)) {
    if (!product.card) continue;
    product.branches = branches.map((b) => ({ ...b, stock: b.stock ?? product.card.collection }));
  }
  return products;
}

// Door builder doors (fixtures/door-builder-data.json, never edited) for the
// doors listing and door pages, shaped like the listing's cards (plp.json)
// and the product catalogue (products.json), so both pages use the same
// partials. Sizes as the builder offers them (rules.ts sizeOptions –
// suspected data errors are not offered); the first one offered is chosen to
// start with. null = not stated, never filled in.
// Ratings, badges and stock are FICTIONAL demo data (fixtures/doors-demo.json),
// as the Cement listing's placeholder copy – for every door, including those
// the captured data has as not sold online. ASSUMPTION (concept): the "from"
// price is used for every size (the price per size isn't known).
const DOOR_TYPES = { internal: 'Internal door', fire: 'Fire door', external: 'External door' };
function doorCatalogue() {
  const data = fixture('door-builder-data.json');
  const demo = fixture('doors-demo.json').doors;
  const { branches } = fixture('branches.json');
  const doors = data.doors.map((d) => {
    const sizes = sizeOptions(d);
    const offered = sizes.filter((s) => !s.blocked);
    const first = offered[0];
    const href = `/site/doors/${d.id}.html`;
    const img = `/site/img/door-builder/${d.id}.jpg`;
    const stated = (v) => v ?? 'Not stated';
    const extra = demo[d.id] ?? {};
    const card = {
      id: d.id,
      name: d.name,
      sku: d.code ?? null,
      // Size chips: the width of each size (unique per door), the one the
      // card adds first; a size the builder doesn't offer is greyed.
      sizes: sizes.map((s) => ({
        label: String(s.size.w),
        full: s.label,
        blocked: s.blocked,
        selected: s.index === first.index,
      })),
      img,
      href,
      rating: extra.rating ?? null,
      reviews: extra.reviews ?? 0,
      // A demo badge, else the fire rating.
      badge: extra.badge ?? d.fireRating,
      badgeKind: extra.badge ? extra.badgeKind : 'sharp',
      price: { status: 'available', exVat: d.priceExVat, from: d.priceIsFrom },
      collection: extra.collection,
      delivery: extra.delivery,
    };
    // The basket line names the size (the card adds the first size offered).
    card.item = {
      ...basketItem(card, { uom: 'each', breadcrumb: ['Doors', DOOR_TYPES[d.type]] }),
      name: `${d.name} – ${first.label}`,
    };
    return {
      ...d,
      href,
      sizeOptions: sizes,
      firstSizeIndex: first.index,
      card,
      // Product page content (pdp.njk), as a products.json entry.
      sku: d.code ?? null,
      breadcrumb: ['Doors'],
      crumbLinks: { Doors: '/site/doors.html' },
      uom: 'each',
      options: {
        label: 'Size (height x width x thickness)',
        inName: true,
        selected: 0,
        // The first size is the card's line (no option key), so the same
        // door and size from the listing and the page share a basket line.
        values: offered.map((s, i) => ({
          label: s.label,
          multiplier: 1,
          uom: 'each',
          key: i === 0 ? '' : `size-${s.index}`,
          sizeIndex: s.index,
        })),
      },
      // As the other product pages: the prototype's branch has the door's own
      // stock, the others the fixed demo stock (branches.json).
      branches: branches.map((b) => ({ ...b, stock: b.stock ?? card.collection })),
      gallery: [{ src: img, thumb: img, alt: d.name }],
      overview: [],
      benefits: [],
      specs: [
        ['Brand', stated(d.brand)],
        ['Type', DOOR_TYPES[d.type]],
        ['Fire rating', d.type === 'fire' ? stated(d.fireRating) : 'None'],
        ['Construction', stated(d.construction)],
        ['Finish', stated(d.finish)],
        ['Sizes', sizes.map((s) => s.label).join(', ')],
        ['Weight', d.weightKg == null ? 'Not stated' : `${d.weightKg} kg`],
        ...(d.type === 'fire' ? [['Certification', stated(d.certification)]] : []),
        ['Item code', stated(d.code)],
      ],
    };
  });
  // Filters as the listing's: live controls that don't narrow yet (plp.njk).
  const facet = (id, label, values, open = false) => {
    const counts = new Map();
    values.filter(Boolean).forEach((v) => counts.set(v, (counts.get(v) ?? 0) + 1));
    return {
      id,
      label,
      open,
      options: [...counts].map(([l, count]) => ({ label: l, count, checked: false })),
    };
  };
  return {
    captured: data.meta.captured,
    doors: Object.fromEntries(doors.map((d) => [d.id, d])),
    plp: {
      breadcrumb: ['Home', 'Doors'],
      title: 'Doors',
      count: doors.length,
      sort: ['Relevance', 'Price: low to high', 'Price: high to low', 'Name: A to Z'],
      filters: [
        facet(
          'door-type',
          'Door Type',
          doors.map((d) => DOOR_TYPES[d.type]),
          true,
        ),
        facet(
          'fire-rating',
          'Fire Rating',
          doors.map((d) => d.fireRating),
        ),
        facet(
          'brand',
          'Brand',
          doors.map((d) => d.brand),
        ),
      ],
      products: doors.map((d) => d.card),
    },
  };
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
          return withItems(fixture('home.json'));
        },
        get megaMenu() {
          return fixture('mega-menu.json');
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
          return withItems(fixture('plp.json'));
        },
        get productPool() {
          return productPool();
        },
        get catalogue() {
          return catalogue();
        },
        get doorCatalogue() {
          return doorCatalogue();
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
