// Bundle the three static pages into a local, double-clickable download.
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
const read = file => readFileSync(join(root, file), 'utf8');
const icon = 'data:image/svg+xml;base64,' + Buffer.from(read('icon.svg')).toString('base64');

function inline(file) {
  const relative = path => read(join(dirname(file), path.split('?')[0]));
  const scripts = [];
  const html = read(file)
    .replace('src="icon.svg"', 'src="' + icon + '"')
    .replace(/href="(?:\.\.\/)?icon.svg"/, 'href="' + icon + '"')
    .replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, css) => '<style>' + relative(css) + '</style>')
    .replace(/<script defer src="([^"]+)"><\/script>/g, (_, js) => {
      scripts.push(relative(js));
      return '';
    });
  // Keep embedded snippets (e.g. Vue's closing script tag) safe inside script text.
  const js = scripts.join('\n;\n').replaceAll('</script>', '<\\/script>');
  return html.replace('</body>', () => '<script>' + js + '</script>\n</body>');
}

const pages = {
  editor: inline('index.html')
    .replaceAll("location.replace('demo.html' + location.search)", "location.replace('?view=demo&' + location.search.slice(1))")
    .replaceAll("'demo.html?curve='", "'?view=demo&curve='")
    .replaceAll("'examples/palette.html' + (en ? '?lang=en' : '')", "'?view=palette' + (en ? '&lang=en' : '')"),
  demo: inline('demo.html').replaceAll('index.html?lang=', '?lang='),
  palette: inline('examples/palette.html').replaceAll('../index.html?lang=en', '?lang=en')
    .replaceAll('../index.html', '?lang=zh').replace('id="language" href="?lang=en"', 'id="language" href="?view=palette&lang=en"')
    .replace("href = '?lang=zh'", "href = '?view=palette&lang=zh'")
};
const data = JSON.stringify(pages).replaceAll('<','\\u003c');
const result = `<!doctype html><meta charset="utf-8"><!--\n${read('LICENSE')}--><script>
  const offlinePages = ${data};
  const view = new URLSearchParams(location.search).get('view');
  const page = Object.hasOwn(offlinePages, view) ? offlinePages[view] : offlinePages.editor;
  const doc = new DOMParser().parseFromString(page, 'text/html');
  document.replaceChild(document.importNode(doc.documentElement, true), document.documentElement);
  for (const inert of [...document.scripts]) {
    const script = document.createElement('script');
    script.textContent = inert.textContent;
    inert.replaceWith(script);
  }
</script>`;
mkdirSync(join(root, 'dist'), { recursive: true });
writeFileSync(join(root, 'dist/Curve-Loaders.html'), result);
