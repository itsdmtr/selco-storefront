# Door builder prototype: build brief for Claude Code

## What to build

A clickable prototype of a "complete the door" flow for a builders' merchant. The user picks a door, and the flow walks them through every other part needed to hang it, showing only parts that fit. It ends with a parts list, quantities and a total.

It is a concept prototype to support a pitch to Selco Builders Warehouse. It is not a Selco site.

## Hard rules

1. **Use only `door-builder-data.json`.** Do not add, rename or invent products, prices, sizes, codes or attributes. If something is missing, show it as missing.
2. **`null` means unknown.** Never fill a null with an assumption. A product with a null in the attribute a rule needs is not a confirmed match.
3. **Apply the `rules` array as written.** Each rule has a `basis`. Show that basis in the UI where a rule filters or requires something (see "Honesty in the UI").
4. **Never say a fire door set is compliant, certified or approved.** Use the wording in rule R22.
5. **No Selco branding.** No logo, no brand colours, no copied page layout. Neutral styling, with a visible label: "Concept prototype. Product data captured from selcobw.com on 16 Dec 2026. Prices may be out of date."
6. Every product row links to its `url`.

## The data file

`door-builder-data.json` holds 15 doors, 11 linings and frames, 9 hinges, 10 latches and locks, 5 handles, 13 packs and kits, 5 Jigtech accessories, 2 closers, 2 intumescent seals, 23 rules, and a `notCaptured` list.

Fields to know:

- `source`: `product-page` (attributes read from the product's own page) or `listing` (only name, price and URL are known).
- `priceExVat`: use this price. `listingPriceExVat`, where present, is a conflicting price seen on the category page. `priceIsFrom: true` means the real price may be higher for some sizes.
- `buyOnline: false`: the door can only be ordered in a branch.
- `flags`: data problems found on the source page. Show them.
- `suitsDoorWidths`, `fireRated`, `maxDoorKg`, `fireDoorSuitable`, `includesHinges`, `includesLatch`, `doorThicknessMm`, `function`: the attributes the rules filter on.

## Flow

One screen per step, with a running summary panel (parts, quantities, total ex VAT and inc VAT). Steps that do not apply are skipped, not shown disabled.

**Step 0: Job**
- Door type: internal, fire (FD30), external. (R1)
- Number of identical doors (default 1).

**Step 1: Door**
- List doors of the chosen type. Card shows name, brand, finish, "from" price, and a "branch order only" tag when `buyOnline` is false.
- Pick a size from the door's `sizes`. Size sets width, height and thickness for all later steps.
- Show the door's `flags`. For the Mexicano FD30, block or warn on the 686mm size as its flag says.

**Step 2: Lining or frame**
- Internal and fire: ask wall type first (100mm block or timber stud, or 75mm stud) and pre-select by R4b.
- Filter by R2, R3, R5.
- If nothing matches, show the R4 message and let the user continue without a lining.
- Linings with `suitsDoorWidths: null` go in a separate "size not confirmed" group.

**Step 3: Function**
- Passage (latch only), bathroom (privacy), lockable. (R10)
- External doors: lockable only.

**Step 4: Handles, as a pack or separately**
- Offer two routes: "Pack" or "Choose parts separately".
- Packs: filter by door type and thickness (R13, R14, R15). For fire doors, the only pack-style option is the Union fire door kit, and only when function is lockable (R19).
- Separately: go to steps 5 to 7.

**Step 5: Latch or lock** (skipped if the pack includes one)
- Filter by function (R10) and, on fire doors, by `fireDoorSuitable` (R12).

**Step 6: Handle** (skipped if a pack was chosen)
- Group by `family`, then show the variant matching the function, then finish (R11).
- If a family has no variant for the chosen function, hide the family.

**Step 7: Hinges** (reduced or skipped by pack contents, R13)
- Internal: non-fire hinges, 3 per door by default, user can set 2 (R8).
- Fire: fire hinges only, 3 per door, fixed (R6). Apply the weight rule R7. Show the pads note from R9.
- External: the data has no hinge confirmed for external use. Show non-fire 100mm hinges with a "suitability for external use not confirmed" note.

**Step 8: Fire parts** (fire doors only)
- Intumescent strip: required, 3 per door (R16), with the R17 note.
- Door closer: optional, "where required" (R18).

**Step 9: Summary**
- Table: part, product name, code, unit price, quantity (after pack maths, R21), line total, link.
- Show spare units per line, for example "2 packs of 3 = 6 hinges, 0 spare".
- Totals ex VAT and inc VAT (x 1.2).
- Outcome (R20):
  - All items `buyOnline` true: primary button "Add all to basket" (prototype: show a confirmation only).
  - Any item `buyOnline` false: primary button "Send list to branch for a quote", with the reason shown.
- A "Not confirmed" section listing every flag, null-based note and data-gap rule that applied to this build.
- For fire doors, the R22 sentence, always visible.

## Honesty in the UI

The pitch depends on being clear about what is known. Use three labels:

| Label | When | Rule basis |
|---|---|---|
| "Stated by supplier" | The match comes from a product page | `product-page` |
| "Industry guidance" | The requirement comes from BWF or BMF guidance | `industry-guidance` |
| "Worked out from product data" | The match is calculated from attributes | `derived` |

Rules with basis `data-gap` produce a visible "we could not confirm this" message, never a silent skip.

## Known limits of the data

- Selco publishes no compatibility data. All matching is by attributes and guidance.
- No fire certificate or permitted-component list was available for any door.
- No fire lining for 686mm doors; no lining for 610mm, 711mm or 2032 x 813 internal doors.
- Intumescent groove width, latch backsets and most door weights are not published.
- Architrave, door stops, weather bars, cills, cylinders and letterplates were not captured, so those steps do not exist in this version.
- External doors are the thinnest flow: door, frame, lock, handle. Hinges are unconfirmed.
- Prices are snapshots; five products showed two different prices.

## Technical defaults

- Single-page web app, no backend. React with Vite and TypeScript, or plain HTML and JS if simpler.
- Load the JSON as a static import. Put all rule logic in one module, one function per rule, named by rule id (`r6FireHinges`), so each can be checked against the data file.
- Unit tests for the rule module. Minimum cases:
  - 762mm FD30 door with 100mm block wall returns only the Firecheck 38 x 138 lining.
  - 686mm fire door returns no lining and the R4 message.
  - Fire door with unknown weight returns only 120kg hinges; the 32.25kg Primed FD30 also allows the Class 7 hinge.
  - Victorian Scroll pack on an internal door with 3 hinges per door asks for 1 more hinge per door.
  - 8 doors x 3 fire hinges = 8 packs of 3, 0 spare; 8 doors x 3 internal hinges in packs of 2 = 12 packs, 0 spare; 3 doors x 3 = 5 packs, 1 spare.
  - Any build with the Vancouver or an oak FD30 door ends in "send to branch".
- Responsive, keyboard accessible, WCAG 2.1 AA contrast.
- Do not fetch anything from selcobw.com at runtime.
