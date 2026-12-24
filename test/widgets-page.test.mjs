// Your own Widgets page: header: false (no date / title block), bare: true tiles (the board's
// look) and a { type: slideshow } tile of your own.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadHomeView, makeHass } from './harness.mjs';

globalThis.CSS = { supports: (p) => /backdrop-filter/.test(p) };
const hv = await loadHomeView();
globalThis.ResizeObserver ??= class { observe() {} disconnect() {} };
const h = makeHass();
const m = hv.buildModel(h, {});
const page = (config, hass = h) => { const p = new hv.HomeViewPage(); p.setConfig(config); p.hass = hass; return p; };

test('header: false hides the date / title; chips, pills and the ✕ stay', () => {
  const p = page({ page: 'custom', custom: 0, path: 'my-widgets', order: ['my-widgets'],
    options: { custom_pages: [{ path: 'my-widgets', title: 'Widgets', header: false, subview: true, pills: true,
      chips: ['lock.front_door'], sections: [{ tiles: [{ type: 'clock', bare: true }] }] }] } });
  assert.doesNotMatch(p._head.innerHTML, /class="date"/, 'no date block');
  assert.doesNotMatch(p._head.innerHTML, /class="tt"/, 'no title');
  assert.match(p._head.innerHTML, /data-chip=/, 'chips stay');
  assert.match(p._head.innerHTML, /class="pills"/, 'pills stay');
  assert.match(p._head.innerHTML, /data-close-page/, 'the pop-up ✕ stays');

  const plain = page({ page: 'custom', custom: 0, path: 'plain', order: ['plain'],
    options: { custom_pages: [{ path: 'plain', title: 'Plain', sections: [] }] } });
  assert.match(plain._head.innerHTML, /class="date"/, 'no header key: as before');
  assert.match(plain._head.innerHTML, />Plain</);
});

test('header: false with nothing else in it leaves an empty head (no gap); pages_config too', () => {
  const p = page({ page: 'custom', custom: 0, path: 'bare-page', order: ['bare-page'],
    options: { custom_pages: [{ path: 'bare-page', title: 'Bare', header: false, sections: [] }] } });
  assert.equal(p._head.innerHTML, '', '.head:empty takes no room');

  const home = page({ page: 'home', path: 'home', order: ['home'],
    options: { pages_config: { home: { header: false } } } });
  assert.doesNotMatch(home._head.innerHTML, /class="date"/, 'pages_config.<page>.header');
});

test('header: false still shows the title in edit mode (rename, Done)', () => {
  globalThis.sessionStorage.setItem('homeview-edit', '1');
  try {
    const p = page({ page: 'custom', custom: 0, path: 'my-widgets', order: ['my-widgets'],
      options: { custom_pages: [{ path: 'my-widgets', title: 'Widgets', header: false, sections: [] }] } });
    assert.match(p._head.innerHTML, />Widgets</, 'the title is back while editing');
    assert.match(p._head.innerHTML, /data-edit-off/, 'and the edit bar with Done');
  } finally { globalThis.sessionStorage.removeItem('homeview-edit'); }
});

test('bare: true reaches date / clock / forecast / agenda, entity and card tiles', () => {
  for (const type of ['date', 'clock', 'forecast', 'agenda']) {
    assert.equal(hv.userTile({ type, bare: true }, h, m).bare, true, type);
  }
  assert.equal(hv.userTile({ entity: 'lock.front_door', bare: true }, h, m).bare, true);
  assert.equal(hv.userTile({ card: { type: 'markdown', content: 'x' }, bare: true }, h, m).bare, true);
  assert.equal(hv.userTile({ entity: 'lock.front_door' }, h, m).bare, false, 'off unless written');
  assert.deepEqual(hv.oddTiles([{ tiles: [{ type: 'slideshow' }] }], m), [], 'slideshow is a tile type now');
});

test('pane: true reaches weather, card and entity tiles, and marks the tile hv-pane', () => {
  // the shade a bare agenda sits on (the board's clear-glass pane), for a tile beside one:
  // a weather tile and a card on the normal tile glass read lighter than the agenda
  assert.equal(hv.userTile({ type: 'weather', pane: true }, h, m).pane, true);
  assert.equal(hv.userTile({ card: { type: 'markdown', content: 'x' }, pane: true }, h, m).pane, true);
  assert.equal(hv.userTile({ entity: 'lock.front_door', pane: true }, h, m).pane, true);
  assert.equal(hv.userTile({ type: 'weather' }, h, m).pane, false, 'off unless written');
  const p = page({ page: 'custom', custom: 0, path: 'my-widgets', order: ['my-widgets'],
    options: { custom_pages: [{ path: 'my-widgets', title: 'Widgets', header: false,
      sections: [{ tiles: [
        { type: 'agenda', bare: true, size: '2x2' },
        { type: 'weather', pane: true, size: '2x2' },
        { card: { type: 'markdown', content: 'x' }, pane: true, size: '2x2' },
        { type: 'weather', size: '2x2' },
      ] }] }] } });
  const byKind = (k, pane) => p._tiles.find((t) => t.spec.kind === k && !!t.spec.pane === pane);
  assert.ok(byKind('agenda', false).classList.contains('hv-pane'), 'bare agenda: pane, as before');
  assert.ok(byKind('weather', true).classList.contains('hv-pane'), 'pane weather: the same pane');
  assert.ok(byKind('card', true).classList.contains('hv-pane'), 'pane card: the same pane');
  assert.ok(!byKind('weather', false).classList.contains('hv-pane'), 'plain weather: tile glass, unchanged');
});

test('slideshowTile: folder resolution follows Widgets; guests never get a named folder', () => {
  const spec = { kind: 'slideshow' };
  assert.equal(hv.slideshowTile(h, { widgets: { slideshow: 'samples', slideshow_interval: 30 } }, spec, false).folder, 'samples');
  assert.equal(hv.slideshowTile(h, { widgets: { slideshow: 'samples', slideshow_interval: 30 } }, spec, false).interval, 30);
  const own = hv.slideshowTile(h, { widgets: { slideshow: 'samples' } },
    { ...spec, slideshow: 'media-source://media_source/local/Photos', slideshow_interval: 120 }, false);
  assert.equal(own.folder, 'media-source://media_source/local/Photos');
  assert.equal(own.interval, 120);
  assert.equal(hv.slideshowTile(h, {}, { ...spec, slideshow: false }, false), null, 'slideshow: false = no tile');
  assert.equal(hv.slideshowTile(h, { widgets: { slideshow: false } }, spec, false), null, 'Widgets slideshow off, no folder named');
  const guest = hv.slideshowTile(h, {}, { ...spec, slideshow: 'media-source://media_source/local/Family' }, true);
  assert.equal(guest.folder, 'samples', 'guests: the samples, never the tile\'s folder');
  assert.equal(hv.slideshowTile(h, { guest: { slideshow: false } }, spec, true), null, 'guest slideshow off = no tile');
});

test('a DIY widgets page builds: bare tiles, the slideshow, the glass pane marks', () => {
  const p = page({ page: 'custom', custom: 0, path: 'my-widgets', order: ['my-widgets'],
    options: { widgets: { slideshow: 'samples' },
      custom_pages: [{ path: 'my-widgets', title: 'Widgets', header: false, background: { photo_aura: true },
        sections: [{ tiles: [
          { type: 'date', bare: true, size: '2x3' }, { type: 'clock', bare: true, size: '2x2' },
          { type: 'forecast', bare: true, size: '2x2' }, { type: 'slideshow', size: '3x3' },
          { type: 'agenda', bare: true, days: 14, max: 5, size: '3x3' },
        ] }] }] } });
  const kinds = p._tiles.map((t) => t.spec.kind);
  for (const k of ['date', 'clock', 'forecast', 'slideshow', 'agenda']) assert.ok(kinds.includes(k), k);
  const show = p._tiles.find((t) => t.spec.kind === 'slideshow' && t.spec.size[0] === 3);
  assert.equal(show.spec.folder, 'samples', 'the tile shares the background\'s folder (the same photo)');
  const fc = p._tiles.find((t) => t.spec.kind === 'forecast');
  assert.ok(fc.classList.contains('hv-pane'), 'bare forecast: the board\'s clear-glass pane');
  const clock = p._tiles.find((t) => t.spec.kind === 'clock');
  assert.ok(clock.classList.contains('hv-bigshadow'), 'bare clock: the board\'s soft shadow');
  assert.doesNotMatch(p._head.innerHTML, /class="date"/);
});

test('header: title / date / none keep one line, or none; true and absent unchanged', () => {
  const mk = (header) => page({ page: 'custom', custom: 0, path: 'p', order: ['p'],
    options: { custom_pages: [{ path: 'p', title: 'Plain', ...(header === undefined ? {} : { header }),
      chips: ['lock.front_door'], sections: [] }] } });
  const full = mk(undefined)._head.innerHTML;
  assert.equal(mk(true)._head.innerHTML, full, 'header: true = absent, byte for byte');
  assert.equal(mk('none')._head.innerHTML, mk(false)._head.innerHTML, 'header: none = false, byte for byte');
  const title = mk('title')._head.innerHTML;
  assert.doesNotMatch(title, /class="date"/, 'title only: no date line');
  assert.match(title, />Plain</, 'title only: the title stands');
  assert.match(title, /data-chip=/, 'title only: chips stay');
  const date = mk('date')._head.innerHTML;
  assert.match(date, /class="date"/, 'date only: the date line stands');
  assert.doesNotMatch(date, /class="tt"/, 'date only: no title');
  assert.match(date, /data-chip=/, 'date only: chips stay');
  // pages_config on a built-in page too
  const home = page({ page: 'home', path: 'home', order: ['home'],
    options: { pages_config: { home: { header: 'title' } } } });
  assert.doesNotMatch(home._head.innerHTML, /class="date"/, 'pages_config.<page>.header: title');
  assert.match(home._head.innerHTML, /class="tt"/);
});

test('header: a wrong value falls back to the full block, with an admin note; edit mode shows all', () => {
  const p = page({ page: 'custom', custom: 0, path: 'p', order: ['p'],
    options: { custom_pages: [{ path: 'p', title: 'Plain', header: 'banana', sections: [] }] } });
  assert.match(p._head.innerHTML, /class="date"/, 'invalid: the full block, as without the key');
  assert.match(p._head.innerHTML, />Plain</);
  const walk = (el) => [el, ...(el.children || []).flatMap(walk)];
  assert.ok(walk(p._root).some((c) => c.className === 'note'
    && /header: "banana" isn't true, false, title, date or none/.test(c.textContent || '')), 'the admin note shows');
  globalThis.sessionStorage.setItem('homeview-edit', '1');
  try {
    const e = page({ page: 'custom', custom: 0, path: 'p', order: ['p'],
      options: { custom_pages: [{ path: 'p', title: 'Plain', header: 'date', sections: [] }] } });
    assert.match(e._head.innerHTML, />Plain</, 'edit mode: the title is back (rename, Done)');
    assert.match(e._head.innerHTML, /data-edit-off/);
  } finally { globalThis.sessionStorage.removeItem('homeview-edit'); }
});
