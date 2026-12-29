// Puts the page together from src/ into public/index.html. No packages needed: node build.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const read = f => readFileSync(new URL('./src/' + f, import.meta.url), 'utf8');
const data = f => read('data/' + f).trim();
const font = f => readFileSync(new URL('./src/fonts/' + f, import.meta.url)).toString('base64');

const faces = [['Alegreya Sans', 'sans', 400], ['Alegreya Sans', 'sans', 500], ['Alegreya Sans', 'sans', 700], ['Alegreya SC', 'sc', 500], ['Alegreya SC', 'sc', 700]];
const fonts = faces.map(([name, id, w]) => `@font-face{font-family:'${name}';font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${font(`alegreya-${id}-${w}.woff2`)}) format('woff2')}`).join('');
// Big data parses faster from a string than from a JavaScript object.
const asString = s => "JSON.parse('" + s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/<\//g, '<\\/') + "')";

const parts = {
  '/*FONTS*/': fonts,
  '/*ENGINE*/': read('engine.js'),
  '/*CRAFTENGINE*/': read('craft.js'),
  '/*PRICES*/': read('prices.js').replace('/*SNAP*/', () => data('saved-prices.json')),
  '/*GOALS*/': read('goals.js'),
  '/*ADVISE*/': read('advise.js').replace(/\/\*MK\*\/.*?;\n/, () => data('market.json') + ';\n'),
  '/*CONV*/': read('conv.js'),
  '/*DB*/': data('runeforged.json'),
  '/*CRAFT*/': asString(data('items.json')),
  '/*RANK*/': data('practice-crafts.json'),
  '/*CNAME*/': data('currency-names.json'),
  '/*SELLS*/': data('live-listings.json'),
  '/*CRAFTUI*/': read('ui.js'),
};

let page = read('page.html');
for (const [mark, text] of Object.entries(parts)) {
  if (!page.includes(mark)) throw new Error('Missing in page.html: ' + mark);
  page = page.replace(mark, () => text);
}
mkdirSync(new URL('./public/', import.meta.url), { recursive: true });
writeFileSync(new URL('./public/index.html', import.meta.url), page);
console.log(`public/index.html, ${(page.length / 1024).toFixed(0)} KB`);
