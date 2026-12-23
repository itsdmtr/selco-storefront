// Gibson (headings) from Adobe Fonts, web project lca7fcm – the project's
// allowed domains must include every host that serves the prototype.
// Added from script rather than a <link> in <head> so the page never waits
// on Adobe's servers: headings show in Inter first and switch to Gibson once
// it arrives (see --font-display in the design tokens).
// It starts as media="print": WebKit holds back every author style – and the
// first paint – while any stylesheet in <head> is loading, even one added
// from script, so an "all" sheet here would make Safari wait on Adobe and let
// scripts (the postcode modal) run against an unstyled page.
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = 'https://use.typekit.net/lca7fcm.css';
link.media = 'print';
link.addEventListener('load', () => (link.media = 'all'), { once: true });
document.head.append(link);
