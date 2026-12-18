// Alpine boot, CSP build – the same build Hyvä's Hyva/default-csp theme loads.
// Component modules register with Alpine.data() inside `alpine:init`, exactly
// as they would in an inline <script> in a .phtml template. See ADR 0003.
import './reset.js'; // first: a hard refresh clears saved state before components start
import './fonts.js';
import Alpine from '@alpinejs/csp';
import './components/dialog.js';
import './components/disclosure.js';
import './components/mega-nav.js';
import './components/mega-menu.js';
import './components/mini-basket.js';
import './components/added-panel.js';
import './components/toast.js';
import './components/quantity.js';
import './components/postcode-field.js';
import './components/retry.js';
import './components/wireframe.js';
import './components/add-sheet.js';
import './components/buy-box.js';
import './components/basket.js';
import './components/checkout.js';
import './components/site-header.js';
import './components/carousel.js';
import './components/location.js';
import './components/mobile-header.js';
import './components/plp.js';
import './components/pdp.js';
import './components/branch-modal.js';

window.Alpine = Alpine;
// Start once the page's own script has registered its components. In a
// build, Vite bundles a page script (layouts/base.njk head block) and this
// file into one entry and runs this file first, so start on the next
// microtask – after every module of the page has run.
queueMicrotask(() => Alpine.start());
