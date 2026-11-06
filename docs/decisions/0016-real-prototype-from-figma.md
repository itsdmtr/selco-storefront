# 0016 – Real prototype from Figma

- **Status:** Accepted
- **Date:** 04/11/2026

## Context

Visual design now comes from Figma ("Selco – E-com Platform (Web)",
file `AwQtF3DrsEYcEqq0wIZSiE`). The wireframes and design drafts settled
structure and behaviour on neutral tokens; the real prototype is built from
the Figma screens. It will later be deployed (GitHub + Vercel), but not yet.

## Decision

1. **Real prototype pages live in `prototype/src/site/`** with
   `layouts/site.njk` and partials in `partials/site/`. No review bars or
   annotations. Wireframes, design drafts and the component gallery stay as
   they are.
2. **Brand values go through tokens, never hard-coded.** Figma variables
   (`Tailwind/blue/600`, `Tailwind/yellow/400`) and raw hex values used in the
   file became `color.brand.*` primitives with semantic names (`primary`,
   `accent`, `on-accent`, `brand-deep`, `brand-subtle`, `brand-muted`,
   `brand-pale`, `accent-subtle`, `accent-line`, `focus-inverse`). Raw-hex
   ones are marked so the designers can turn them into variables. `primary`
   is now Selco blue everywhere, including the gallery.
3. **Assets are downloaded into `prototype/public/site/`** from Figma;
   temporary Figma URLs are never referenced (a test checks the build).
   From the full homepage (05/11/2026) images are resized to twice their
   largest display size (photos as JPEG) with macOS `sips` – no new
   dependency; crops are unchanged.
4. **Desktop follows the Figma frame to the pixel** (a geometry test at
   1600 px guards it). Breakpoints without a design are adapted and marked
   ASSUMPTION in the partials until mobile and tablet designs arrive.
5. **Full-width layout on the Figma grid:** 12 columns, 40 px margins and
   40 px gutters (`container-site` + `grid-site`), fluid up to 1600 px (the
   Figma frame) and centred beyond; bar backgrounds always run full width,
   and the utility bar (account links, VAT switch) and main header bar
   (logo, location, search) keep their content full width at any size (design decision, 04/11/2026; was 1920 px). `?grid` overlays
   the columns. Below 1024 px the grid is an ASSUMPTION (4/8 columns, 16 px).
   The desktop layout starts at a **1200 px window** (`xl`) and scales down
   to it as one unit, with 24 px side margins at 1200 px growing to the
   design's 40 px at 1280 px – as walmart.com does at 1200 px (design
   decision, 06/11/2026; was 1280 px with 40 px margins, 05/11/2026). The **footer and the trade card promo** run full
   width like the header bars: the footer keeps the Figma 504 : 1096 split
   and its link columns scale with the window.
6. **Hero banners scale as one block** from their 1520 px design width:
   ratios, gaps, inner padding and text-box widths scale; type does not.
   They use 24 px gaps and don't snap to the 12-column grid – kept as drawn
   (confirmed by design, 04/11/2026). From the final homepage (11811:7502,
   05/11/2026) titles are white on a navy gradient (no highlight box) and
   every CTA is the yellow Secondary button; the workwear and plastering
   banners have new images. Below 1536 px the small banners' buttons use
   12 px side padding so their labels stay on one line.
7. Copy comes from the design; customer data (location, basket) stays
   fictional fixtures.
8. **Buttons come from the component library** "Selco – Hyvä UI V2.8"
   (Button 1286:12715): Primary (blue), Secondary (yellow), Tertiary
   (outline), Transparent; sizes S–2XL; leading, trailing and icon-only;
   default, hover, focus, active and disabled. One `.btn` component in
   `css/main.css` (Hyvä naming), with colours and shadows as tokens. The
   earlier drafts' outline `secondary` became `tertiary` and `ghost` became
   `transparent`. Focus is the library's pale halo only, without the site's
   navy outline (design decision, 04/11/2026). Known risk: the halo is
   under 3:1 against white and yellow (WCAG 1.4.11, 2.4.13).
9. **Full homepage** (Figma 1.1_Homepage 11698:12356): Discover Real Deals,
   New Offers (scrolling row, previous / next), shop by category, Save On
   Patio & Garden, Trending Tools, services, trade card promo and footer.
   Product names, prices and promo copy are the designer's placeholder copy
   (`fixtures/home.json`), never seeded; inc. VAT is calculated.
   Deviations from the design, for accessibility (WCAG 1.4.3): the green
   badges and delivery text use green-700 (#15803d) instead of green-600
   (#16a34a, 3.3:1 with white). Known risk: white promo copy sits on
   photography behind a 50% navy gradient – contrast depends on each image.

10. **Postcode modal** (Figma 1.2_Homepage - Location 11811:7548): opens on
    the first visit; the header location reads "Not specified" until a
    postcode is chosen and reopens the modal. "Continue without postcode",
    Escape or a click outside skip it, remembered on this device. The field
    is an ARIA combobox; as a prototype, any text suggests GU1 1LA, which
    sets delivery to GU1 1LA and collection from Selco Guildford. The
    suggestion list isn't designed yet (ASSUMPTION). "Continue without
    postcode" keeps the design's grey override of the library Tertiary
    button (`.btn-neutral`).

11. **Hard refresh resets the prototype** (05/11/2026): Cmd+Shift+R
    (macOS) or Ctrl+Shift+R / Ctrl+F5 (Windows) clears everything the
    prototype remembers (`selco-*` local storage – postcode, VAT switch,
    announcement, listing view – and session storage); a normal refresh
    keeps it. The browser sends `Cache-Control: no-cache` only on a hard
    refresh, so the dev and preview servers mark it with a short-lived
    cookie (`vite-plugin-hard-reload.js`) and `js/reset.js` clears state
    before components start. Caveats: with DevTools "Disable cache" on,
    every refresh is a hard one; a static host (Vercel) needs the same rule.

12. **Inputs come from the component library** "Selco – Hyvä UI V2.8"
    (Input field 1331:14308): one `.field` component in `css/main.css`
    (the bordered box, on the control or on a wrapper with icons or − / +),
    plus `.field-label`, `.field-hint` and `.field-message-*`. States:
    hover, active, focus (4 px halo, no outline – as for buttons),
    filled, disabled; feedback error / warning / success (`aria-invalid`
    = error). 44 px by default; where a page design draws a field taller
    it keeps that height (postcode modal 56 px). Used by every text field,
    select, postcode field and quantity stepper; the header search pill
    keeps its own design, and checkboxes and radios aren't part of this
    component. Deviations for WCAG 1.4.3: message text uses rose-600,
    amber-700 and emerald-700 instead of the library's 500 shades
    (3.6, 2.1 and 2.5:1). Known risks, as designed: the default border
    (slate-300) and the warning and success borders are under 3:1
    (WCAG 1.4.11), and the halo is under 3:1.

13. **Homepage components are shared with the draft pages** (05/11/2026):
    the final product card (`partials/site/product-item.njk`, with the PRD
    states added in its look), the section title (`section-title.njk`), and
    the site header, footer and postcode modal (the modal doesn't open by
    itself on draft pages). Used on the listing grid, the PDP's and basket's
    product rails and the component gallery. Not changed, as they are
    different components: basket lines, the listing's list view, the PDP
    buy box and checkout. Prices lead with ex. VAT and swap with the
    header's VAT switch. ADR 0013 is superseded in part. The draft header
    stays only in the component gallery, for the mega menu, until the
    mega menu is designed.

14. **Draft pages follow the chosen location** (05/11/2026): the listing,
    product, buy box, product card and basket drafts name the postcode and
    branch chosen in the postcode modal, and update as soon as it changes.
    With none chosen they say "your postcode" / "your branch", and the stock
    finder drops its "your branch" row. "Change postcode", "Change branch" and
    "Change your location" open the postcode modal. ASSUMPTION: one branch
    serves both collection and delivery for the chosen postcode, since the
    modal sets a single branch – so "X and Y don't stock these" becomes
    "X doesn't stock these".

15. **Desktop from a 1200 px window, like walmart.com** (06/11/2026):
    at 1200 px Walmart keeps its full desktop layout – one header row,
    banners side by side, full product rows, 24 px margins, no sideways
    scroll. The `xl` breakpoint moved from 1280 to 1200 px and the site
    margin is fluid (`--site-margin`: 24 px at 1200 px → 40 px at 1280 px),
    so 1280 px and up are unchanged. At 1200 px content is 1152 px. The
    header category links scroll sideways when they don't fit, as Walmart's
    category pills do. `xl` is a design-system token, so drafts and gallery
    pages switch 80 px earlier too.

16. **Phones follow the Figma mobile homepage** 11824:10790 (402 px), below
    1024 px (06/11/2026; replaces the walmart.com-based version):
    - **Header:** announcement lead only; an 80 px row – menu, Selco oval
      logo centred, account and basket; a 56 px search pill; a two-line
      56 px location bar. The header row scrolls away with the page;
      scrolling up slides it back in from the top, and it settles into its
      place at the top of the page (design decision, 06/11/2026). No
      category row – categories are in the menu. The ways-to-shop strip
      scrolls sideways, items split by rules.
    - **Sections:** banners and offers 320 × 420, product cards 272 px,
      categories 130 px, services 256 × 365 – each a row that scrolls
      sideways, 24 px apart (40 px in Patio and Trending); promo cards
      420 px tall; 24 px padding and the M button on banners and promos;
      products before the promo in Trending Tools; no "View all" or offer
      arrows.
    - **Postcode modal on phones** (below 640 px, Figma 11831:3252 and
      11831:4358): a bottom sheet with Confirm above "Continue without
      postcode"; tapping its postcode field opens a full-screen postcode
      search (field and Cancel at the top, "Search results" below). The
      results are the design's placeholder rows; any of them sets GU1 1LA
      and returns to the sheet, ready to confirm. From 640 px the modal
      keeps its suggestion list.
    - **Menu** (Figma 11831:4569): full screen – logo and round close
      button; Log In and Get a Trade Card; Categories (image, label,
      chevron); VAT Settings with the large switch; Services. Slides in
      from the left and back out. A category opens level 2 (Figma
      11834:5726) – always Building Materials in the prototype, as
      designed; sections with a chevron open level 3, their subcategories
      ("All <section>" first; level 3 has no design yet, so it reuses level
      2's layout). Category order from the design; subcategory names and
      order from selcobw.com's navigation (06/11/2026; Roofing, Plaster &
      Dry Lining, Insulation and Plastics & Drainage are their own sections
      there). Levels push in from the right and slide back on "back".
    - **Motion:** always ease-out (`--ease-out`), `--duration-slow`
      (0.32 s); none with reduced motion.
    - **Kept from before** (no mobile design for it): the full-screen
      product search. Trade card promo and footer as before; Trustpilot and
      social centred when the footer stacks (below 1200 px).

17. **Product listing** (`/site/listing.html`, 06/11/2026) – Figma desktop
    11822:9577, mobile top part and card 11844:9216. PROTOTYPE: always the
    Cement listing; every category and subcategory link (header, banners,
    homepage sections, menu, search, draft product and basket pages) lands
    here. The 11 products are the design's (fixtures/plp.json).
    - Desktop: breadcrumb, 40/48 title ("Cement"), "22 items", Sort by;
      filter column 350 : 1130 beside 4 columns from 1536 px, 3 from
      1200 px, 2 from 1024 px. Every card is the same height whatever the
      name length: the top part reserves a two-line name (square image +
      178 px), so a one-line name leaves the space above the quantity
      (627 px at 265 px wide; the design fixes 634, i.e. 23 px instead of 16
      above the quantity on two-line cards).
    - Active filter chips: filter name slate-600 (the design's slate-500 is
      3.9:1 on the chip), value slate-700, as designed.
    - Phones: breadcrumb scrolls to its end; "Sort & Filter" opens the
      filters full screen, sliding in from the right (no design yet –
      ASSUMPTION); below 640 px the horizontal list card (`productItem`
      layout 'list').
    - Filters work as controls (ticks ↔ chips, Clear all, groups open and
      close, Show all) but don't narrow the products yet – the design's
      default ticks would leave one product. Sorting reorders them. Groups
      the design draws closed, and two extra options behind "Show all",
      are ASSUMPTIONS.
    - New: "Customers Favourite" badge (yellow, navy text), tokens
      `display-xl`, `link`, `checkbox-checked`, `filter-chip`. Filter counts
      use slate-500, not the design's slate-400 (2.6:1 on white). Checkbox
      labels are 24 px rows so the whole label meets SC 2.5.8.

18. **No focus ring on the search fields** (06/11/2026, design decision):
    the header search and the phone's full-screen search show only the
    caret when focused. Trade-off: weaker than WCAG 2.4.7's focus-visible
    guidance and the site's ring elsewhere; revisit with an accessibility
    review. The phone search pill (a button) keeps a keyboard-only ring.

## Consequences and open points

- **Fonts:** Inter isn't self-hosted yet (needs a dependency or font files);
  Gibson (banner headlines) is licensed – needs Selco's files and licence.
  Both fall back to system fonts.
- **Images:** the exported PNGs total ~12 MB; LCP on simulated mobile is far
  over budget (PR-XCT-01). Needs resized/compressed delivery copies – in
  production Hyvä/Commerce generate responsive images.
- **Deployment** to GitHub/Vercel needs ADR 0012 revised first (private repo,
  protected preview, no indexing).
- **Location in drafts:** joined up – see decision 14. The component
  gallery and wireframes keep the fictional ZY1 4AB and Northgate Trade
  Centre, since they show states rather than a customer's session.
- **Design questions:** "Available for collection" is orange on the Fence
  Wicket Gate card although Collect is enabled (shown neutral here); a few
  inc. VAT figures in the design don't match ex. VAT + 20%. (The plastering
  banner now has its own copy – updated in Figma 06/11/2026.)
- **Library notes for design:** "Only" and "Only (Round)" icon buttons are
  identical (both round); button colours are raw hex, not Figma variables.
