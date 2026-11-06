// Gibson (headings) from Adobe Fonts, web project lca7fcm – the project's
// allowed domains must include every host that serves the prototype.
// Added from script rather than a <link> in <head> so the page never waits
// on Adobe's servers: headings show in Inter first and switch to Gibson once
// it arrives (see --font-display in the design tokens).
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = 'https://use.typekit.net/lca7fcm.css';
document.head.append(link);
