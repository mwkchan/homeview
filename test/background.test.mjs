// background: { photo_aura: true } — the Widgets photo aura behind a whole page (custom pages and
// pages_config.<page>): where its photos come from, the guest rules, the admin notes, the CSS layer.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadHomeView, makeHass, El } from './harness.mjs';

globalThis.CSS = { supports: (p) => /backdrop-filter/.test(p) };
const hv = await loadHomeView();
globalThis.ResizeObserver ??= class { observe() {} disconnect() {} };
const h = makeHass();
const W = { widgets: { slideshow: 'media-source://media_source/local/Photos', slideshow_interval: 90, slideshow_thumbnail: '{dir}/.@__thumb/s800{name}' } };

test('background: no config, photo_aura: false and an empty block are no background (as before)', () => {
  for (const bg of [undefined, null, false, {}, { photo_aura: false }, { veil: 0.4 }, 'yes']) {
    assert.equal(hv.pageBackground(h, W, bg, false), null, JSON.stringify(bg));
  }
  assert.deepEqual(hv.backgroundNotes(undefined), []);
  assert.deepEqual(hv.backgroundNotes(true), []);
});

test('background: photo_aura draws from the Widgets slideshow (folder, interval, thumbnail)', () => {
  assert.deepEqual(hv.pageBackground(h, W, { photo_aura: true }, false),
    { folder: W.widgets.slideshow, interval: 90, thumbnail: W.widgets.slideshow_thumbnail, veil: undefined });
  assert.deepEqual(hv.pageBackground(h, W, true, false), hv.pageBackground(h, W, { photo_aura: true }, false), 'background: true is the short form');
  // widgets.slideshow: false is respected: no source, no background
  assert.equal(hv.pageBackground(h, { widgets: { slideshow: false } }, { photo_aura: true }, false), null);
});

test('background: its own folder and interval win; samples and false work', () => {
  const bg = hv.pageBackground(h, W, { photo_aura: true, slideshow: 'samples', slideshow_interval: 120, veil: 0.35 }, false);
  assert.deepEqual(bg, { folder: 'samples', interval: 120, thumbnail: W.widgets.slideshow_thumbnail, veil: 0.35 });
  assert.equal(hv.pageBackground(h, W, { photo_aura: true, slideshow: false }, false), null);
  assert.equal(hv.pageBackground(h, W, { slideshow: 'samples' }, false).folder, 'samples', 'naming a folder is enough');
  assert.equal(hv.pageBackground(h, W, { photo_aura: true, veil: 2 }, false).veil, 1, 'the veil is clamped');
  assert.equal(hv.pageBackground(h, W, { photo_aura: true, veil: -1 }, false).veil, 0);
});

test('background: a fixed image, and only a safe address', () => {
  assert.deepEqual(hv.pageBackground(h, W, { image: '/local/wallpaper.jpg' }, false), { image: '/local/wallpaper.jpg', veil: undefined });
  assert.equal(hv.pageBackground(h, W, { image: 'javascript:alert(1)' }, false), null);
});

test('background: guests never get the family photos (guest.slideshow or the samples)', () => {
  const cfg = { ...W, guest: { entity: 'input_boolean.guests' } };
  assert.equal(hv.pageBackground(h, cfg, { photo_aura: true }, true).folder, 'samples');
  assert.equal(hv.pageBackground(h, cfg, { image: '/local/family.jpg' }, true).folder, 'samples', 'not the fixed picture either');
  assert.equal(hv.pageBackground(h, cfg, { slideshow: W.widgets.slideshow }, true).folder, 'samples', 'nor a folder the page names');
  const own = { ...W, guest: { entity: 'input_boolean.guests', slideshow: 'media-source://media_source/local/Guest' } };
  assert.equal(hv.pageBackground(h, own, { photo_aura: true }, true).folder, 'media-source://media_source/local/Guest');
  const off = { ...W, guest: { entity: 'input_boolean.guests', slideshow: false } };
  assert.equal(hv.pageBackground(h, off, { photo_aura: true }, true), null);
  assert.equal(hv.pageBackground(h, cfg, { photo_aura: true }, true).thumbnail, undefined, 'no family thumbnail pattern for guests');
});

test('background: the admin notes name unknown keys and out-of-range values', () => {
  assert.deepEqual(hv.backgroundNotes({ photo_aura: true, slideshow: 'samples', veil: 0.5 }), []);
  assert.match(hv.backgroundNotes({ photoaura: true })[0], /unknown key photoaura/);
  assert.match(hv.backgroundNotes({ veil: 2 })[0], /veil: is 0 to 1/);
  assert.match(hv.backgroundNotes({ slideshow_interval: 1 })[0], /slideshow_interval/);
  assert.match(hv.backgroundNotes({ image: '/local/a.jpg', slideshow: 'samples' })[0], /the image wins/);
  assert.match(hv.backgroundNotes('yes')[0], /background: is true/);
});

test('background: the layer is fixed behind the page, veiled, and gone in forced colours', () => {
  assert.match(hv.PAGE_CSS, /\.pgaura \{ position:fixed; inset:0; z-index:-1;[^}]*pointer-events:none; \}/);
  assert.match(hv.PAGE_CSS, /\.pgaura::after \{[^}]*background:var\(--hv-pg-veil, var\(--g-veil\)\)/);
  assert.match(hv.PAGE_CSS, /\.pgaura > canvas\.aura\.on \{ opacity:1; \}/);
  assert.match(hv.PAGE_CSS, /@media \(forced-colors: active\) \{ \.pgaura \{ display:none; \} \}/);
  assert.match(hv.PAGE_CSS, /\.pgaura-tile \{ position:fixed;[^}]*opacity:0; pointer-events:none;/);
});

test('background: photoAura draws into a page layer given as the host, crossfaded like the board', () => {
  const drawn = [];
  const mkCanvas = () => { const c = new El('canvas'); c.getContext = () => ({ set filter(v) { this.f = v; }, clearRect() {}, drawImage: (img, ...a) => drawn.push([img, a, c]) }); return c; };
  const ce = document.createElement; document.createElement = (t) => (t === 'canvas' ? mkCanvas() : new El(t));
  const host = new El('div'); host.classList.add('pgaura'); host.prepend = (c) => host.children.unshift(c);
  const ric = globalThis.requestIdleCallback; globalThis.requestIdleCallback = (f) => f();
  try {
    hv.photoAura({ _auraHost: host }, { naturalWidth: 1600 });
    assert.equal(drawn.length, 1);
    assert.deepEqual(drawn[0][1], [-2, -2, 52, 34]);
    assert.equal(host.children.filter((c) => c.localName === 'canvas').length, 2);
  } finally { document.createElement = ce; globalThis.requestIdleCallback = ric; }
});

test('background: a custom page and a built-in page render the layer; classic and night do not', () => {
  const bg = { photo_aura: true, slideshow: 'samples' };
  const custom = new hv.HomeViewPage();
  custom.setConfig({ page: 'custom', custom: 0, path: 'heating', order: ['heating'],
    options: { custom_pages: [{ path: 'heating', title: 'Heating', background: bg, sections: [] }] } });
  custom.hass = h;
  const walk = (el) => [el, ...(el.children || []).flatMap(walk)];
  const layers = walk(custom._root).filter((c) => c.className === 'pgaura');
  assert.equal(layers.length, 1, 'the custom page has the background layer');
  assert.ok(custom._tiles.some((t) => t.spec.kind === 'slideshow' && t.spec.folder === 'samples' && t._auraHost === layers[0]),
    'driven by a hidden slideshow tile sharing the folder state');

  const home = new hv.HomeViewPage();
  home.setConfig({ page: 'home', path: 'home', order: ['home'], options: { pages_config: { home: { background: bg } } } });
  home.hass = h;
  assert.equal(walk(home._root).filter((c) => c.className === 'pgaura').length, 1, 'pages_config.home.background works too');

  const classic = new hv.HomeViewPage();
  classic.setConfig({ page: 'home', path: 'home', order: ['home'], options: { style: 'classic', pages_config: { home: { background: bg } } } });
  classic.hass = h;
  assert.equal(walk(classic._root).filter((c) => c.className === 'pgaura').length, 0, 'classic: no layer');

  const plain = new hv.HomeViewPage();
  plain.setConfig({ page: 'home', path: 'home', order: ['home'], options: {} });
  plain.hass = h;
  assert.equal(walk(plain._root).filter((c) => c.className === 'pgaura').length, 0, 'no config: as before');
});
