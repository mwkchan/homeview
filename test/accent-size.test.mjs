// accent: (the Widgets board's orange on bare tiles, or a colour of your own) and fractional
// tile sizes (2x2.5, to the quarter cell).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadHomeView, makeHass, El } from './harness.mjs';

globalThis.CSS = { supports: (p) => /backdrop-filter/.test(p) };
const hv = await loadHomeView();
globalThis.ResizeObserver ??= class { observe() {} disconnect() {} };
const h = makeHass();
const m = hv.buildModel(h, {});
const page = (config, hass = h) => { const p = new hv.HomeViewPage(); p.setConfig(config); p.hass = hass; return p; };
const custom = (pg, options = {}) => page({ page: 'custom', custom: 0, path: pg.path, order: [pg.path],
  options: { ...options, custom_pages: [pg] } });

test('accentVars: orange is the board\'s, names/hues/CSS colours resolve, junk is null', () => {
  assert.deepEqual(hv.accentVars(true, false),
    { '--hv-accent': '#E8640C', '--hv-accent-tx': '#9A3A00', '--hv-clock-num': 'var(--hv-fg)' });
  assert.equal(hv.accentVars('orange', true)['--hv-accent'], '#FF9F45', 'dark / night');
  assert.equal(hv.accentVars('board', false)['--hv-accent'], '#E8640C');
  assert.equal(hv.accentVars('teal', false)['--hv-accent'], 'hsl(170 78% 50%)');
  assert.equal(hv.accentVars(265, true)['--hv-accent'], 'hsl(265 82% 62%)');
  assert.equal(hv.accentVars('#123456', false)['--hv-accent'], '#123456');
  assert.match(hv.accentVars('#123456', false)['--hv-accent-tx'], /color-mix/, 'deepened for text on light');
  assert.equal(hv.accentVars('#123456', true)['--hv-accent-tx'], '#123456');
  for (const v of [undefined, null, false, 'banana; background:url(x)', {}]) {
    assert.equal(hv.accentVars(v, false), null, JSON.stringify(v));
  }
  assert.deepEqual(hv.accentNotes('orange'), []);
  assert.match(hv.accentNotes('banana; x')[0], /isn't a colour/);
});

test('bare date / clock get the board orange; page and tile accent: win; plain tiles unchanged', () => {
  const p = custom({ path: 'my-widgets', title: 'Widgets', header: false, sections: [{ tiles: [
    { type: 'date', bare: true }, { type: 'clock', bare: true }, { type: 'date' },
    { entity: 'lock.front_door', bare: true, accent: 'teal' },
    { type: 'clock', bare: true, accent: false },
  ] }] });
  const [date, clock, plain, lock, optedOut] = p._tiles;
  assert.equal(date.style._props['--hv-accent'], '#E8640C', 'bare date: board orange, not the page tint');
  assert.equal(date.style._props['--hv-accent-tx'], '#9A3A00', 'the weekday shade');
  assert.equal(clock.style._props['--hv-clock-num'], 'var(--hv-fg)', 'numerals in the foreground, as on the board');
  assert.deepEqual(plain.style._props, {}, 'a non-bare tile keeps the page tint');
  assert.equal(lock.style._props['--hv-accent'], 'hsl(170 78% 50%)', 'the tile\'s own accent');
  assert.deepEqual(optedOut.style._props, {}, 'accent: false opts out of the board orange');

  const pg = custom({ path: 'tinted', title: 'Tinted', accent: 'purple', sections: [{ tiles: [
    { type: 'date', bare: true }, { type: 'clock', bare: true, accent: 'orange' }] }] });
  assert.equal(pg._root.style._props['--hv-accent'], 'hsl(265 78% 50%)', 'page accent: on the root');
  const [d2, c2] = pg._tiles;
  assert.deepEqual(d2.style._props, {}, 'bare tile inherits the page accent');
  assert.equal(c2.style._props['--hv-accent'], '#E8640C', 'tile accent beats page accent');

  const pc = page({ page: 'home', path: 'home', order: ['home'],
    options: { pages_config: { home: { accent: 'orange' } } } });
  assert.equal(pc._root.style._props['--hv-accent'], '#E8640C', 'pages_config.<page>.accent');
});

test('parseSize: fractions to the quarter cell, full/half/auto unchanged', () => {
  assert.deepEqual(hv.parseSize('2x2.5'), [2, 2.5]);
  assert.deepEqual(hv.parseSize('1.5x1'), [1.5, 1]);
  assert.deepEqual(hv.parseSize([2, 1.5]), [2, 1.5]);
  assert.deepEqual(hv.parseSize('2x2.3'), [2, 2.25], 'rounded to the quarter');
  assert.deepEqual(hv.parseSize('full x 1.5'), ['full', 1.5]);
  assert.deepEqual(hv.parseSize('half'), ['half', 2]);
  assert.deepEqual(hv.parseSize('2xauto'), [2, 'auto']);
  assert.deepEqual(hv.parseSize('2x1'), [2, 1]);
  assert.equal(hv.parseSize('big'), null);
  assert.equal(hv.sizeRounded('2x2.3'), true);
  assert.equal(hv.sizeRounded('2x2.5'), false);
  assert.match(hv.primitiveNotes(h, {}, [{ tiles: [{ type: 'clock', size: '2x2.3' }] }])[0], /quarter cell/);
  assert.deepEqual(hv.primitiveNotes(h, {}, [{ tiles: [{ type: 'clock', size: '2x2.5', accent: 'orange' }] }]), []);
});

test('_layout: a grid with fractional tiles subdivides ×4; integer grids untouched', () => {
  const p = custom({ path: 'my-widgets', title: 'Widgets', header: false, columns: 6, sections: [
    { tiles: [{ type: 'date', bare: true, size: '2x2.5' }, { type: 'clock', bare: true, size: '2x2.5' },
      { type: 'forecast', bare: true, size: '2x1.5' }] },
    { tiles: [{ entity: 'lock.front_door', size: '2x1' }] },
  ] });
  p._layout();
  const [date, clock, forecast, lock] = p._tiles;
  assert.equal(date.style.gridColumn, 'span 8', '2 cells = 8 quarters');
  assert.equal(date.style.gridRow, 'span 10', '2.5 cells = 10 quarters');
  assert.equal(clock.style.gridRow, 'span 10');
  assert.equal(forecast.style.gridRow, 'span 6', '1.5 cells = 6 quarters');
  const grid = date.parentElement;
  assert.match(grid.style.gridTemplateColumns, /^repeat\(\d+, minmax\(0, 1fr\)\)$/);
  const cols = Number(grid.style.gridTemplateColumns.match(/repeat\((\d+)/)[1]);
  assert.equal(cols % 4, 0, 'columns subdivided ×4');
  assert.ok(parseFloat(grid.style.gridAutoRows) > 0, 'quarter row height set');
  assert.equal(lock.style.gridColumn, 'span 2', 'an integer-only grid keeps whole spans');
  assert.equal(lock.style.gridRow, 'span 1');
  assert.ok(!lock.parentElement.style.gridTemplateColumns, 'and its template is untouched');
});
