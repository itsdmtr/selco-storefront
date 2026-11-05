// Minimal Vite plugin: renders Nunjucks in .html pages before Vite processes
// them, so pages can include partials (one per component, mirroring Hyvä
// template boundaries). Output is plain static HTML. See ADR 0007.
import nunjucksLib from 'nunjucks';

export function nunjucks({ templatesDir, context = {}, filters = {} }) {
  const env = new nunjucksLib.Environment(
    new nunjucksLib.FileSystemLoader(templatesDir, { noCache: true }),
    { autoescape: true, throwOnUndefined: false, trimBlocks: false, lstripBlocks: true },
  );

  for (const [name, fn] of Object.entries(filters)) env.addFilter(name, fn);

  return {
    name: 'selco-nunjucks',
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        return env.renderString(html, { ...context, page: ctx.path });
      },
    },
    handleHotUpdate({ file, server }) {
      if (file.endsWith('.njk') || /[/\\]fixtures[/\\][^/\\]+\.json$/.test(file)) {
        server.ws.send({ type: 'full-reload' });
        return [];
      }
      return undefined;
    },
  };
}
