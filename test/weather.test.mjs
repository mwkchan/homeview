// The weather's numbers: one helper (weatherGlance + weatherFoot) for Home's weather tile, the phone's
// one-line one, the small tiles and the Widgets weather — high / low, feels-like, humidity, rain chance.
// Made-up home only.
process.env.TZ = 'America/Los_Angeles';   // west of Greenwich: a day at 00:00 UTC is the evening before here
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { loadHomeView, makeHass, El } from './harness.mjs';

await loadHomeView();   // the browser stubs
const NAMES = ['R', 'PAGES', 'buildModel', 'cache', 'getForecast', 'weatherGlance', 'weatherFoot', 'wxFit', 'fcDay', 'dayLabel', 'WX_RAIN_MIN',
  'HomeViewPage', 'tempHue', 'userTile', 'primitiveNotes'];
const here = dirname(fileURLToPath(import.meta.url));
const dir = mkdtempSync(join(tmpdir(), 'homeview-weather-'));
writeFileSync(join(dir, 'hv.mjs'), `${readFileSync(join(here, '..', 'dist', 'homeview.js'), 'utf8')}\nexport { ${NAMES.join(', ')} };\n`);
const info = console.info; console.info = () => {};
const hv = await import(pathToFileURL(join(dir, 'hv.mjs')).href);
console.info = info;

const NOW = new Date(2026, 10, 25, 20, 30);   // 8:30 pm local: only tonight is left in a forecast
const TODAY = '2026-11-25T12:00:00-08:00', TOMORROW = '2026-11-26T12:00:00-08:00';
const wx = (attrs = {}) => ({ entity_id: 'weather.home', state: 'partlycloudy', attributes: { temperature: 63, temperature_unit: '°F', humidity: 68, ...attrs } });
const day = (o = {}) => ({ datetime: TODAY, temperature: 64, templow: 53, precipitation_probability: 0, condition: 'sunny', ...o });
const glance = (attrs, fc = [day()], h = makeHass(), now = NOW) => hv.weatherGlance(h, wx(attrs), fc, now);
const draw = (h, spec) => { const r = hv.R[spec.kind]; r.key(h, spec); return r.html(h, spec, { refresher() {}, shadowRoot: new El(), visible: true }); };
const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const seed = (entity, fc) => hv.cache.set(`fc:${entity}`, { value: fc, ts: Date.now(), pending: null, listeners: new Set(), used: Date.now() });

test('high / low: today\'s forecast, widened by the current temperature only when the first entry is today\'s', () => {
  assert.deepEqual([glance({}).hi, glance({}).lo], [64, 53]);
  assert.deepEqual([glance({ temperature: 66 }).hi, glance({ temperature: 50 }).lo], [66, 50]);   // late in the day
  const t = glance({ temperature: 66 }, [day({ datetime: TOMORROW })]);
  assert.deepEqual([t.hi, t.lo], [64, 53]);   // tomorrow's entry: the current temperature isn't tomorrow's
  assert.deepEqual([glance({}, []).hi, glance({}, []).lo], [null, null]);   // no forecast
  const noLow = glance({}, [day({ templow: undefined })]);
  assert.deepEqual([noLow.hi, noLow.lo], [64, null]);
  assert.equal(hv.weatherFoot(noLow).html.includes('L:'), false);   // no "L: —"
});

test('a forecast day\'s date: a date alone or 00:00 UTC (Open-Meteo) is that day, also west of Greenwich', () => {
  const h = makeHass();   // this test's browser: Los Angeles
  assert.equal(new Date('2026-11-25T00:00:00+00:00').toDateString(), 'Tue Nov 24 2026');   // why: read as an instant
  assert.equal(hv.fcDay({ datetime: '2026-11-25T00:00:00+00:00' }, h), '2026-11-25');
  assert.equal(hv.fcDay({ datetime: '2026-11-25T00:00:00Z' }, h), '2026-11-25');
  assert.equal(hv.fcDay({ datetime: '2026-11-25' }, h), '2026-11-25');
  assert.equal(hv.fcDay({ datetime: '2026-11-25T06:00:00+00:00' }, h), '2026-11-24');   // a real time: 10 pm here
  assert.equal(hv.fcDay({ datetime: '2026-11-25T00:00:00-08:00' }, h), '2026-11-25');
  assert.equal(hv.fcDay({ datetime: '2026-11-26T00:00:00+00:00', day: '2026-11-25' }, h), '2026-11-25');   // a folded day knows its own
  assert.equal(hv.fcDay({}, h), '');
  // Open-Meteo's today: the current temperature counts (it didn't, read as yesterday evening)
  assert.equal(glance({ temperature: 66 }, [day({ datetime: '2026-11-25T00:00:00+00:00' })]).hi, 66);
});

test('folded forecasts (twice-daily / hourly) carry their local day', async () => {
  const h = makeHass({ extra: { 'weather.nws': { state: 'sunny', attributes: { temperature: 60, supported_features: 4 } } },
    ws: (m) => (m.type === 'call_service' ? { response: { 'weather.nws': { forecast: [
      { datetime: '2026-11-25T18:00:00-08:00', temperature: 55, is_daytime: false, condition: 'cloudy', precipitation_probability: 30 },
      { datetime: '2026-11-26T06:00:00-08:00', temperature: 62, is_daytime: true, condition: 'sunny', precipitation_probability: 10 },
      { datetime: '2026-11-26T18:00:00-08:00', temperature: 48, is_daytime: false, condition: 'clear-night' }] } } } : null) });
  let done; const updated = new Promise((r) => { done = r; });
  hv.getForecast(h, 'weather.nws', () => done());
  await updated;
  const fc = hv.getForecast(h, 'weather.nws');
  assert.deepEqual(fc.map((d) => d.day), ['2026-11-25', '2026-11-26']);
  assert.deepEqual([fc[1].temperature, fc[1].templow, fc[0].precipitation_probability], [62, 48, 30]);
});

test('feels-like: only when it\'s 2 °F (1 °C) or more off and shows as another number; missing = left out', () => {
  assert.equal(glance({ apparent_temperature: 64 }).feels, null);   // 1 °F off: nothing to say
  assert.equal(glance({ apparent_temperature: 61 }).feels, 61);
  assert.equal(glance({ apparent_temperature: 66.2 }).feels, 66.2);
  assert.equal(glance({}).feels, null);   // the entity has none (most providers)
  assert.equal(glance({ apparent_temperature: 'unknown' }).feels, null);
  assert.equal(glance({ temperature: undefined, apparent_temperature: 61 }).feels, null);
  // °C: a degree is nearly 2 °F
  assert.equal(glance({ temperature: 17, temperature_unit: '°C', apparent_temperature: 16 }).feels, 16);
  assert.equal(glance({ temperature: 17, temperature_unit: '°C', apparent_temperature: 16.4 }).feels, null);   // 0.6 °C
  assert.equal(glance({ temperature: 2.4, temperature_unit: '°C', apparent_temperature: 1.6 }).feels, null);
  // no temperature_unit on the entity: the home's unit system
  const metric = makeHass(); metric.config.unit_system = { temperature: '°C' };
  assert.equal(glance({ temperature: 17, temperature_unit: undefined, apparent_temperature: 16 }, [day()], metric).feels, 16);
  assert.equal(glance({ temperature: 17, temperature_unit: undefined, apparent_temperature: 16 }).feels, null);   // °F home: 1° isn't enough
  const foot = hv.weatherFoot(glance({ apparent_temperature: 59.6 })).html;
  assert.match(text(foot), /Feels 60°/);
});

test('humidity: the entity\'s own, with the humidity icon; nonsense left out', () => {
  assert.equal(glance({}).hum, 68);
  assert.equal(glance({ humidity: undefined }).hum, null);
  assert.equal(glance({ humidity: 'unavailable' }).hum, null);
  assert.equal(glance({ humidity: 140 }).hum, null);
  const foot = hv.weatherFoot(glance({})).html;
  assert.match(foot, /title="Humidity"><span class="ic"><i data-i="mdi:water-percent"><\/i><\/span>68%/);
  assert.doesNotMatch(foot, /water-outline|% RH/);
});

test(`rain: today's chance from ${20} %, with a rain icon (never the humidity's)`, () => {
  assert.equal(hv.WX_RAIN_MIN, 20);
  for (const [p, want] of [[0, null], [10, null], [19, null], [20, 20], [93, 93], [120, 100], [null, null], ['abc', null]]) {
    assert.equal(glance({}, [day({ precipitation_probability: p })]).rain, want, `chance ${p}`);
  }
  const foot = hv.weatherFoot(glance({}, [day({ precipitation_probability: 30 })])).html;
  assert.match(foot, /title="Chance of rain"><span class="ic"><i data-i="mdi:weather-rainy"><\/i><\/span>30%/);
  assert.doesNotMatch(foot, /umbrella|water-outline|weather-pouring/);
});

test('the footer: H / L, feels, humidity, rain in that order; the short line H / L and rain (humidity without a forecast)', () => {
  const g = glance({ apparent_temperature: 59 }, [day({ precipitation_probability: 40 })]);
  const full = hv.weatherFoot(g);
  assert.equal(text(full.html), 'H:64° L:53° Feels 59° 68% 40%');
  assert.deepEqual([...full.html.matchAll(/data-i="([^"]+)"/g)].map((x) => x[1]), ['mdi:water-percent', 'mdi:weather-rainy']);
  const short = hv.weatherFoot(g, false);
  assert.equal(text(short.html), 'H:64° L:53° 40%');
  assert.equal(text(hv.weatherFoot(glance({}, []), false).html), '68%');   // no forecast: the humidity
  assert.equal(hv.weatherFoot(glance({ humidity: undefined }, [])).html, '');   // nothing at all: no footer
  // more to say = a wider line: the tile sizes it down to stay on one line, never above its old size
  const few = hv.weatherFoot(glance({}));
  assert.ok(full.em > few.em && few.em > 0);
  assert.equal(hv.wxFit(few.em, 88, 5), 5);
  assert.ok(hv.wxFit(full.em, 88, 5) < 5 && hv.wxFit(full.em, 88, 5) * full.em <= 88.01);
});

test('Home\'s weather tile, the phone\'s line, a small tile and the Widgets weather say the same', () => {
  const h = makeHass({ extra: { 'weather.home': { state: 'partlycloudy', attributes: { temperature: 63, temperature_unit: '°F', humidity: 68, apparent_temperature: 59 } } } });
  seed('weather.home', [day({ datetime: new Date().toISOString(), precipitation_probability: 30 }), day({ datetime: TOMORROW })]);
  const m = hv.buildModel(h, {});
  const home = hv.PAGES.home(h, m, {}).sections[0].tiles.find((t) => t.kind === 'weather');
  const widgets = hv.PAGES.widgets(h, m, {}, {}, { rebuilder() {} }).board.find((t) => t.kind === 'forecast');
  const foot = (html) => text(html.match(/<div class="wxf[^"]*"[^>]*>([\s\S]*?)<\/div>/)[1]);
  const big = draw(h, home), board = draw(h, widgets);
  assert.equal(foot(big), 'H:64° L:53° Feels 59° 68% 30%');
  assert.equal(foot(board), foot(big));
  assert.doesNotMatch(big + board, /water-outline|% RH|H: \d/);
  const compact = draw(h, { ...home, compact: true });
  assert.match(text(compact), /Partly cloudy H:64° L:53° 30%$/);
  assert.doesNotMatch(compact, /water-percent|Feels/);   // the one line stays short
  const small = draw(h, { kind: 'weather', entity: 'weather.home', size: [2, 1] });
  assert.match(text(small), /H:64° L:53° 30%$/);
  const list = draw(h, { kind: 'forecast', entity: 'weather.home' });   // a forecast tile: the same line over its days
  assert.equal(foot(list), foot(big));
});

test('°C homes: the same parts in their own numbers', () => {
  const h = makeHass({ extra: { 'weather.home': { state: 'rainy', attributes: { temperature: 7.4, temperature_unit: '°C', humidity: 91, apparent_temperature: 4.2 } } } });
  seed('weather.home', [day({ datetime: new Date().toISOString(), temperature: 9, templow: 3.6, precipitation_probability: 80 })]);
  const html = draw(h, { kind: 'weather', entity: 'weather.home', size: [2, 2], place: true });
  assert.equal(text(html.match(/<div class="wxf"[^>]*>([\s\S]*?)<\/div>/)[1]), 'H:9° L:4° Feels 4° 91% 80%');
});

// ---- the forecast tile (a list of days, as Apple Weather's) ---------------------------------------------
const rowsOf = (html) => [...html.matchAll(/<div class="fcr">([\s\S]*?)<\/span><\/div>/g)].map((m) => text(m[0]));

test('forecast rows: Today first, then weekdays — midnight-UTC days (Open-Meteo) get their own weekday here', () => {
  const h = makeHass({ extra: { 'weather.om': { state: 'cloudy', attributes: { temperature: 60, temperature_unit: '°F' } } } });
  // west of Greenwich 2027-01-05T00:00Z is Monday evening; the forecast means Tuesday
  seed('weather.om', ['2027-01-05', '2027-01-06', '2027-01-07'].map((d, i) => ({ datetime: `${d}T00:00:00+00:00`, temperature: 60 + i, templow: 50, condition: 'cloudy' })));
  assert.deepEqual(rowsOf(draw(h, { kind: 'forecast', entity: 'weather.om' })).map((r) => r.split(' ')[0]), ['Tue', 'Wed', 'Thu']);
  assert.equal(hv.dayLabel(hv.fcDay({ datetime: '2027-01-05T00:00:00+00:00' }, h), h), 'Tue');
  assert.equal(hv.dayLabel('2027-01-05', { locale: { language: 'de' } }, { weekday: 'long' }), 'Dienstag');   // the dashboard's language
  // today's entry says Today, and has the weather line's high / low (the current temperature counts)
  const w = makeHass({ extra: { 'weather.home': { state: 'rainy', attributes: { temperature: 66, temperature_unit: '°F', humidity: 90 } } } });
  seed('weather.home', [day({ datetime: new Date().toISOString(), temperature: 61, templow: 50, precipitation_probability: 80 }), day({ datetime: TOMORROW, temperature: 57, templow: 46, precipitation_probability: 10 })]);
  const html = draw(w, { kind: 'forecast', entity: 'weather.home' });
  const rows = rowsOf(html);
  assert.match(rows[0], /^Today 80% 50° 66°$/);   // 66: now, warmer than the forecast's 61
  assert.match(rows[1], /^\w{3} 46° 57°$/);   // 10 %: no chance shown
  assert.match(text(html.match(/<div class="wxf[^>]*>([\s\S]*?)<\/div>/)[1]), /^H:66° L:50° /);
  assert.equal((html.match(/<b style="left:/g) || []).length, 1);   // the "now" dot: today's row only
});

test('forecast rows: range bars on the days\' common scale, coloured cold to hot; nothing missing breaks a row', () => {
  const h = makeHass({ extra: { 'weather.x': { state: 'sunny', attributes: { temperature: 70, temperature_unit: '°F' } } } });
  seed('weather.x', [{ datetime: TOMORROW, temperature: 80, templow: 60, condition: 'sunny' }, { datetime: '2027-01-06T12:00:00-08:00', temperature: 70, templow: null, condition: 'cloudy' },
    { datetime: '2027-01-07T12:00:00-08:00', temperature: null, templow: null, condition: 'fog' }]);
  const html = draw(h, { kind: 'forecast', entity: 'weather.x' });
  const bars = [...html.matchAll(/<i style="left:([\d.]+)%;width:([\d.]+)%/g)].map((m) => [+m[1], +m[2]]);
  assert.deepEqual(bars, [[0, 100], [50, 2]]);   // 60–80 is the whole scale; a high alone is a mark at 70
  assert.equal(rowsOf(html).length, 3);
  assert.match(rowsOf(html)[2], /^\w{3}$/);   // no numbers: just the day and its icon
  assert.doesNotMatch(html, /NaN|undefined|—°/);
  assert.ok(hv.tempHue(20) > hv.tempHue(50) && hv.tempHue(50) > hv.tempHue(80) && hv.tempHue(100) === 0);
  assert.equal(hv.tempHue(10, true), hv.tempHue(50));   // 10 °C = 50 °F
});

test('a forecast tile on a phone is as tall as its days (auto); a fixed tile shows whole days only (.auto off)', () => {
  const h = makeHass();
  seed('weather.home', [day({ datetime: new Date().toISOString() }), day({ datetime: TOMORROW })]);
  assert.match(draw(h, { kind: 'forecast', entity: 'weather.home', phoneSpan: [2, 'auto'] }), /class="t fc auto"/);
  assert.match(draw(h, { kind: 'forecast', entity: 'weather.home', size: [2, 2] }), /class="t fc"/);
  // the phone transform: forecasts auto, small weather tiles one line on 2 rows (both used to get 5 rows)
  const p = new hv.HomeViewPage();
  const page = { sections: [{ tiles: [{ kind: 'forecast', entity: 'weather.home', size: [2, 2] }, { kind: 'forecast', entity: 'weather.home', phoneSpan: [2, 4] },
    { kind: 'weather', entity: 'weather.home', size: [2, 1] }, { kind: 'weather', entity: 'weather.home', size: [2, 2] }] }] };
  p._config = { page: 'custom' };
  p._phonePage(h, {}, page);
  const t = page.sections[0].tiles;
  assert.deepEqual(t.map((x) => [x.kind, x.phoneSpan, !!x.compact]), [['forecast', [2, 'auto'], false], ['forecast', [2, 4], false],
    ['weather', [2, 2], true], ['weather', undefined, false]]);
});

test('big: forces the weather layout; without it, height decides (2 or more is big)', () => {
  const h = makeHass({ extra: { 'weather.home': { state: 'partlycloudy', attributes: { temperature: 63, temperature_unit: '°F', humidity: 68 } } } });
  seed('weather.home', [day({ datetime: new Date().toISOString() })]);
  const bigOf = (html) => /42cqh|40cqh/.test(html);   // the huge temperature only the big layout has
  // default: height decides, fractional heights included
  assert.equal(bigOf(draw(h, { kind: 'weather', entity: 'weather.home', size: [2, 2] })), true);
  assert.equal(bigOf(draw(h, { kind: 'weather', entity: 'weather.home', size: [2, 1.5] })), false);
  // forced both ways
  assert.equal(bigOf(draw(h, { kind: 'weather', entity: 'weather.home', size: [2, 1.5], big: true })), true);
  assert.equal(bigOf(draw(h, { kind: 'weather', entity: 'weather.home', size: [2, 2], big: false })), false);
  // forced big under 1.5 high caps its rows by height, in two steps: at 1.25 the temperature
  // stays 42cqh (the rows total ~87cqh of the tile, so nothing clips) with 10cqh lines; under
  // 1.25 it shrinks to 40cqh with 9cqh lines; at 1.5 the usual sizes stand, uncapped
  const snug = draw(h, { kind: 'weather', entity: 'weather.home', size: [2, 1.25], big: true });
  assert.match(snug, /min\(42cqh, 30cqi\)/);
  assert.match(snug, /min\(clamp\(13px,6cqi,22px\),10cqh\)/);
  assert.match(snug, /font-size:min\(clamp\(10\.5px,7cqi,15px\),8cqh\)/);   // the date, capped too
  assert.match(snug, /padding:4cqh 6% 3\.5cqh/);
  const tight = draw(h, { kind: 'weather', entity: 'weather.home', size: [2, 1], big: true });
  assert.match(tight, /min\(40cqh, 30cqi\)/);
  assert.match(tight, /min\(clamp\(13px,6cqi,22px\),9cqh\)/);
  const usual = draw(h, { kind: 'weather', entity: 'weather.home', size: [2, 1.5], big: true });
  assert.match(usual, /min\(42cqh, 30cqi\)/);
  assert.doesNotMatch(usual, /10cqh|8cqh\)|4cqh/);   // no height caps at 1.5 and up
  // a non-boolean big: is ignored (height decides) and noted for admins
  assert.equal(bigOf(draw(h, { kind: 'weather', entity: 'weather.home', size: [2, 1.5], big: 'yes' })), false);
  assert.match(hv.primitiveNotes(h, {}, [{ tiles: [{ type: 'weather', size: '2x1.5', big: 'yes' }] }])[0], /big: "yes" isn't true or false/);
  assert.deepEqual(hv.primitiveNotes(h, {}, [{ tiles: [{ type: 'weather', size: '2x1.5', big: true }] }]), []);
  // the YAML key reaches the spec
  const m = hv.buildModel(h, {});
  assert.equal(hv.userTile({ type: 'weather', size: '2x1.5', big: true }, h, m).big, true);
  // on a phone: big: true is never made compact, big: false takes the one line at any height
  const p = new hv.HomeViewPage();
  const page = { sections: [{ tiles: [{ kind: 'weather', entity: 'weather.home', size: [2, 1.5], big: true },
    { kind: 'weather', entity: 'weather.home', size: [2, 2], big: false }] }] };
  p._config = { page: 'custom' };
  p._phonePage(h, {}, page);
  assert.deepEqual(page.sections[0].tiles.map((x) => [!!x.compact, x.phoneSpan]), [[false, undefined], [true, [2, 2]]]);
});

test('date_time: false hides the big layout\'s time and date row; without it, unchanged', () => {
  const h = makeHass({ extra: { 'weather.home': { state: 'partlycloudy', attributes: { temperature: 63, temperature_unit: '°F', humidity: 68 } } } });
  seed('weather.home', [day({ datetime: new Date().toISOString() })]);
  const topRow = /align-items:baseline/;   // only the time/date (or place) row is baseline-aligned
  // default and explicit true: the row stands, byte for byte the same markup
  const usual = draw(h, { kind: 'weather', entity: 'weather.home', size: [2, 2] });
  assert.match(usual, topRow);
  assert.match(usual, /justify-content:space-between/);
  assert.equal(draw(h, { kind: 'weather', entity: 'weather.home', size: [2, 2], date_time: true }), usual);
  // hidden at every big height, the rest centred as a group instead of spread out
  for (const spec of [{ size: [2, 2] }, { size: [2, 1.5], big: true }, { size: [2, 1.25], big: true }]) {
    const html = draw(h, { kind: 'weather', entity: 'weather.home', date_time: false, ...spec });
    assert.doesNotMatch(html, topRow);
    assert.match(html, /justify-content:center;gap:3cqh/);
    assert.match(html, /63°/);   // temperature, condition and the weather line stay
    assert.match(html, /Partly cloudy/);
  }
  // Home's place row is the same row: it goes too
  assert.match(draw(h, { kind: 'weather', entity: 'weather.home', size: [2, 2], place: true }), />Home</);
  assert.doesNotMatch(draw(h, { kind: 'weather', entity: 'weather.home', size: [2, 2], place: true, date_time: false }), />Home</);
  // the small layout never had the row: untouched either way
  assert.equal(draw(h, { kind: 'weather', entity: 'weather.home', size: [2, 1], date_time: false }),
    draw(h, { kind: 'weather', entity: 'weather.home', size: [2, 1] }));
  // a non-boolean is ignored (the row stands) and noted for admins
  assert.match(draw(h, { kind: 'weather', entity: 'weather.home', size: [2, 2], date_time: 'no' }), topRow);
  assert.match(hv.primitiveNotes(h, {}, [{ tiles: [{ type: 'weather', date_time: 'no' }] }])[0], /date_time: "no" isn't true or false/);
  assert.deepEqual(hv.primitiveNotes(h, {}, [{ tiles: [{ type: 'weather', date_time: false }] }]), []);
  // the YAML key reaches the spec
  const m = hv.buildModel(h, {});
  assert.equal(hv.userTile({ type: 'weather', date_time: false }, h, m).date_time, false);
});
