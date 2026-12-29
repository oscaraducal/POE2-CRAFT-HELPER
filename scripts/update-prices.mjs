// Gets currency prices from Grinding Gear Games' public Currency Exchange feed
// and writes public/prices-live.js. It downloads each finished hour only once.
// Docs: https://www.pathofexile.com/developer/docs/reference#currencyexchange
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';

const FEED = process.env.PRICE_FEED || 'https://web.poecdn.com/api/currency-exchange/poe2';
const AGENT = 'PoE2CraftHelper/1.0 (+https://github.com/oscaraducal/POE2-CRAFT-HELPER)';
const KEEP = 12; // hours
const CACHE = '.price-cache';
const PRE = 'Metadata/Items/Currency/';
const CORE = ['CurrencyRerollRare', 'CurrencyModValues', 'CurrencyAddModToRare']; // Chaos, Divine, Exalted
const PERMANENT = /^(Standard|Hardcore|Early Access|HC |SSF)|Ruthless|Solo|\(PL\d+\)/;

mkdirSync(CACHE, { recursive: true });
const thisHour = Math.floor(Date.now() / 3.6e6) * 3600;

async function getHour(hour) {
  const file = `${CACHE}/${hour}.json`;
  if (existsSync(file)) return true;
  const res = await fetch(`${FEED}/${hour}`, { headers: { 'User-Agent': AGENT }, signal: AbortSignal.timeout(60000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const leagues = {};
  for (const m of (await res.json()).markets || []) {
    const [a, b] = m.market_id.split('|');
    if (!a.startsWith(PRE) || !b.startsWith(PRE)) continue;
    const x = a.slice(PRE.length), y = b.slice(PRE.length);
    if (x.includes('/') || y.includes('/') || !(CORE.includes(x) || CORE.includes(y))) continue;
    (leagues[m.league] ??= []).push([x, y, m.volume_traded[a], m.volume_traded[b]]);
  }
  // The current challenge league is the busiest one that is not permanent, hardcore, solo or private.
  const names = Object.keys(leagues).sort((p, q) => leagues[q].length - leagues[p].length);
  const league = names.find(n => !PERMANENT.test(n)) || names[0];
  if (!league) return false;
  writeFileSync(file, JSON.stringify({ league, m: leagues[league] }));
  return true;
}

for (let k = 1; k <= KEEP; k++) {
  const hour = thisHour - 3600 * k;
  try {
    if (!(await getHour(hour))) console.log(`${new Date(hour * 1000).toISOString()}  not ready yet`);
  } catch (e) {
    console.log(`${new Date(hour * 1000).toISOString()}  ${e.message}`);
  }
}

const saved = readdirSync(CACHE).filter(f => /^\d+\.json$/.test(f)).map(f => +f.slice(0, -5)).sort((a, b) => b - a);
for (const old of saved.slice(KEEP * 2)) rmSync(`${CACHE}/${old}.json`);
const hours = saved.slice(0, KEEP).map(h => [h, JSON.parse(readFileSync(`${CACHE}/${h}.json`, 'utf8'))]);
if (!hours.length) {
  console.log('::warning::No live prices. The site shows its saved prices.');
} else {
  const league = hours[0][1].league;
  const list = hours.filter(([, d]) => d.league === league).map(([h, d]) => [h, d.m]);
  mkdirSync('public', { recursive: true });
  writeFileSync('public/prices-live.js', `window.POE2_PRICES=${JSON.stringify({ made: Math.floor(Date.now() / 1000), league, hours: list })};`);
  console.log(`${league}: ${list.length} hours, newest ends ${new Date((list[0][0] + 3600) * 1000).toISOString()}`);
}
