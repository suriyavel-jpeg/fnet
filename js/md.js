// Markdown-lite (paragraphs, **bold**, "- " bullets) + KaTeX + whitelisted SVG diagrams.
import { esc } from './store.js';

const SVG_TAGS = new Set(['svg', 'g', 'line', 'path', 'rect', 'circle', 'ellipse', 'polygon', 'polyline', 'text', 'tspan']);
const SVG_ATTR = /^(viewBox|class|x|y|x1|y1|x2|y2|cx|cy|r|rx|ry|d|points|width|height|transform|text-anchor|dx|dy)$/;
function cleanSvg(src) {
  const doc = new DOMParser().parseFromString(src, 'image/svg+xml');
  const root = doc.documentElement;
  if (root.nodeName !== 'svg' || doc.querySelector('parsererror')) return '';
  for (const el of [root, ...root.querySelectorAll('*')]) {
    if (!SVG_TAGS.has(el.nodeName)) { el.remove(); continue; }
    for (const at of [...el.attributes]) if (!SVG_ATTR.test(at.name)) el.removeAttribute(at.name);
  }
  root.setAttribute('class', 'diag'); root.setAttribute('role', 'img'); root.setAttribute('aria-label', 'Diagram');
  return new XMLSerializer().serializeToString(root);
}

export function mdHtml(src = '') {
  const svgs = [];
  src = src.replace(/<svg[\s\S]*?<\/svg>/g, m => `\u0000${svgs.push(cleanSvg(m)) - 1}\u0000`);
  return src.trim().split(/\n\s*\n/).map(block => {
    if (/^\u0000\d+\u0000$/.test(block.trim())) return block.trim().replace(/\u0000(\d+)\u0000/, (_, i) => svgs[i]);
    const lines = block.split('\n');
    const inline = s => esc(s).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/\u0000(\d+)\u0000/g, (_, i) => svgs[i]);
    if (lines.every(l => /^\s*- /.test(l))) return `<ul>${lines.map(l => `<li>${inline(l.replace(/^\s*- /, ''))}</li>`).join('')}</ul>`;
    return `<p>${lines.map(inline).join('<br>')}</p>`.replace(/<p>(\s*\$\$[\s\S]*?\$\$\s*)<\/p>/, '<div>$1</div>');
  }).join('');
}

const mathOptions = {
  delimiters: [
    { left: '$$', right: '$$', display: true },
    { left: '\\[', right: '\\]', display: true },
    { left: '\\(', right: '\\)', display: false },
    { left: '$', right: '$', display: false },
  ],
  ignoredClasses: ['katex', 'katex-display'],
  ignoredTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code', 'svg'],
  throwOnError: true,
  trust: false,
};
// The script and its embedded-font stylesheet normally load before the app.
// Retry a failed request once, sharing that retry across all visible fields.
let retry;
const styles = document.querySelector('link[href^="math.css"]');
if (styles) {
  // Failed requests may still produce an empty, inaccessible CSSStyleSheet.
  let loaded = false;
  try { loaded = !!styles.sheet?.cssRules.length; } catch {}
  if (!loaded) styles.href = 'math.css?retry=1';
}
export function math(el) {
  if (window.renderMathInElement) {
    window.renderMathInElement(el, mathOptions);
    return;
  }
  retry ??= new Promise(resolve => {
    const script = document.createElement('script');
    script.src = 'math.js?retry=1';
    script.onload = script.onerror = () => resolve(!!window.renderMathInElement);
    document.head.append(script);
  });
  retry.then(ready => {
    if (!el.isConnected) return;
    if (ready) math(el);
    else if (!document.querySelector('#mathError')) {
      const warning = document.createElement('p');
      warning.id = 'mathError';
      warning.className = 'err';
      warning.setAttribute('role', 'alert');
      warning.textContent = 'Equations could not load. Check your connection and reload the page.';
      document.querySelector('#main').prepend(warning);
    }
  });
}
export function md(el, src) { el.innerHTML = mdHtml(src); el.classList.add('md'); math(el); return el; }
