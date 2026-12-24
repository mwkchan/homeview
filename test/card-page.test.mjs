// card: { type: … } on a custom page — one Lovelace card filling the whole page: resolution,
// the admin notes, the CSS, and a rendered page (no header block, no sections, no background).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadHomeView, makeHass, El } from './harness.mjs';

globalThis.CSS = { supports: (p) => /backdrop-filter/.test(p) };
const hv = await loadHomeView();
globalThis.ResizeObserver ??= class { observe() {} disconnect() {} };
const h = makeHass();
const CARD = { type: 'custom:cielo-weather-card', entity: 'weather.home' };

test('card page: resolution — the page\'s own card, else pages_config, built-in pages never', () => {
  assert.deepEqual(hv.pageCard({ path: 'weather', card: CARD }, {}, 'weather'), CARD);
  assert.deepEqual(hv.pageCard({ path: 'weather' }, { pages_config: { weather: { card: CARD } } }, 'weather'), CARD);
  assert.deepEqual(hv.pageCard({ path: 'weather', card: CARD }, { pages_config: { weather: { card: { type: 'markdown' } } } }, 'weather'), CARD, 'its own wins');
  assert.equal(hv.pageCard(null, { pages_config: { home: { card: CARD } } }, 'home'), null, 'a built-in page keeps its own face');
  for (const bad of [undefined, null, false, true, 'markdown', {}, { entity: 'weather.home' }, { type: '' }, [CARD]]) {
    assert.equal(hv.pageCard({ path: 'w', card: bad }, {}, 'w'), null, JSON.stringify(bad));
  }
});

test('card page: the admin notes', () => {
  assert.deepEqual(hv.cardPageNotes({ card: CARD }, CARD, undefined), []);
  assert.match(hv.cardPageNotes({ card: { entity: 'weather.home' } }, null, undefined)[0], /with its type:/);
  assert.match(hv.cardPageNotes({ card: CARD, sections: [{ tiles: [] }] }, CARD, undefined)[0], /sections: is left out/);
  assert.match(hv.cardPageNotes({ card: CARD }, CARD, { photo_aura: true })[0], /background: is left out/);
  assert.deepEqual(hv.cardPageNotes({ card: CARD }, CARD, false), [], 'background: false is no clash');
  assert.deepEqual(hv.cardPageNotes({}, null, undefined), [], 'no card: no note');
});

test('card page: edge to edge, no wallpaper, controls floating over', () => {
  // the page keeps its own background behind the card (glass too, instead of the wallpaper):
  // a translucent part of the card shows HomeView's mode, not HA's dashboard behind a
  // transparent page — cielo's forecast deck read dark on a bright page that way
  assert.match(hv.PAGE_CSS, /\.page\.cardpage \{ padding:0; background:var\(--hv-bg\); \}/);
  assert.match(hv.PAGE_CSS, /\.page\.cardpage\.glass \{ background:var\(--hv-bg\); \}/);
  assert.match(hv.PAGE_CSS, /\.page\.cardpage\.glass::before \{ display:none; \}/);
  // color-scheme follows HomeView's mode, for a card's light-dark() colours
  assert.match(hv.PAGE_CSS, /\.page \{[^}]*color-scheme:light; \}/);
  assert.match(hv.PAGE_CSS, /\.page\.hv-dark \{[^}]*color-scheme:dark; \}/);
  assert.match(hv.PAGE_CSS, /\.fscard \{ position:absolute; inset:0; overflow:hidden; \}/);
  assert.match(hv.PAGE_CSS, /\.page\.cardpage \.head \{ position:absolute;[^}]*pointer-events:none; \}/);
  assert.match(hv.PAGE_CSS, /\.page\.cardpage\.has-dots \{ padding-bottom:0; \}/);
});

test('card page: renders the card alone — sections and background left out, header implied off', () => {
  const page = new hv.HomeViewPage();
  page.setConfig({ page: 'custom', custom: 0, path: 'weather', order: ['weather', 'home'],
    options: { custom_pages: [{ path: 'weather', title: 'Weather', card: CARD, pills: true, chips: true,
      background: { photo_aura: true, slideshow: 'samples' },
      sections: [{ tiles: [{ entity: 'light.kitchen' }] }] }] } });
  page.hass = h;
  const walk = (el) => [el, ...(el.children || []).flatMap(walk)];
  const all = walk(page._root);
  assert.equal(page._root.classList.contains('cardpage'), true);
  assert.equal(all.filter((c) => c.className === 'fscard').length, 1);
  assert.equal(all.filter((c) => c.className === 'pgaura').length, 0, 'no background layer');
  assert.equal(page._page.noHead, true, 'no date / title block');
  assert.deepEqual(page._page.fullCard, CARD);
  assert.ok(page._page.chips?.length, 'chips still resolve (they float over the card)');
  const cards = page._tiles.filter((t) => t.spec.kind === 'card');
  assert.equal(cards.length, 1, 'the one card, and no section tiles');
  assert.equal(cards[0].spec.fullCard, true);
  assert.equal(cards[0].spec.bare, true);
  assert.equal(cards[0]._hvFree, true, 'not a grid tile');
  assert.ok(all.some((c) => c.className === 'note' && /sections: is left out/.test(c.textContent || '')), 'the admin note shows');
});

test('card page: header: true brings the title back; a plain custom page is unchanged', () => {
  const titled = new hv.HomeViewPage();
  titled.setConfig({ page: 'custom', custom: 0, path: 'weather', order: ['weather'],
    options: { custom_pages: [{ path: 'weather', title: 'Weather', card: CARD, header: true }] } });
  titled.hass = h;
  assert.equal(titled._page.noHead, undefined);
  assert.equal(titled._root.classList.contains('cardpage'), true);

  const plain = new hv.HomeViewPage();
  plain.setConfig({ page: 'custom', custom: 0, path: 'heating', order: ['heating'],
    options: { custom_pages: [{ path: 'heating', title: 'Heating', sections: [] }] } });
  plain.hass = h;
  assert.equal(plain._root.classList.contains('cardpage'), false);
  assert.equal(plain._page.fullCard, undefined);
});

test('card page: header: title / date bring that line back over the card; none and wrong values stay bare', () => {
  const mk = (header) => {
    const p = new hv.HomeViewPage();
    p.setConfig({ page: 'custom', custom: 0, path: 'weather', order: ['weather'],
      options: { custom_pages: [{ path: 'weather', title: 'Weather', card: CARD, header }] } });
    p.hass = h; return p;
  };
  const title = mk('title');
  assert.equal(title._page.noHead, undefined);
  assert.doesNotMatch(title._head.innerHTML, /class="date"/, 'title over the card, no date');
  assert.match(title._head.innerHTML, />Weather</);
  const date = mk('date');
  assert.match(date._head.innerHTML, /class="date"/, 'date over the card');
  assert.doesNotMatch(date._head.innerHTML, /class="tt"/, 'no title');
  assert.equal(mk('none')._page.noHead, true, 'none: as absent');
  assert.equal(mk('banana')._page.noHead, true, 'a wrong value: the card page default (none), with a note');
});

test('card page: the card gets a card tile\'s surface and theme variables, in either mode', async () => {
  // cielo's forecast deck is color-mix(var(--ha-card-background) 86%, transparent) with
  // var(--primary-text-color) text: a card tile's transparent --ha-card-background (show the
  // tile's glass) made the deck see-through to cielo's own sky — dark under dark text on a
  // bright page — where HA's real surface colour makes it a near-opaque light deck. So the
  // full-screen card's --ha-card-background is that surface (the tile colour, as HA_VARS maps
  // --card-background-color), its box is the tile surface, and hass.themes.darkMode is
  // HomeView's mode (cardHass). A card in a section keeps transparent-over-glass.
  const made = [];
  globalThis.loadCardHelpers = async () => ({ createCardElement: () => { const el = new El('cielo-weather-card'); made.push(el); return el; } });
  const render = async (spec, dark) => {
    const tile = new hv.HomeViewTile();
    tile._spec = spec; tile._hass = h; tile._hvDark = dark;
    tile._renderCard();
    await new Promise((r) => setTimeout(r, 0));
    clearTimeout(tile._pulseT);
    return { tile, box: tile._cardBox, el: made.at(-1) };
  };
  for (const dark of [false, true]) {
    const full = await render({ kind: 'card', card: CARD, bare: true, fullCard: true, size: [1, 1] }, dark);
    const tiled = await render({ kind: 'card', card: CARD, size: [2, 2] }, dark);
    for (const { box, el } of [full, tiled]) {
      assert.equal(box.className, 'hacard', 'HA_VARS from the tile tint, both ways');
      assert.match(box.style.cssText, /background-color:var\(--g-tile, var\(--hv-tile\)\)/, 'the tile surface behind the card');
      assert.match(box.style.cssText, /background-image:var\(--g-sheen, none\)/);
      assert.equal(el.style._props['--primary-text-color'], 'var(--hv-fg)');
      assert.equal(el.style._props['--secondary-text-color'], 'var(--hv-fg2)');
      assert.equal(el.hass.themes.darkMode, dark, 'the card is told HomeView\'s mode');
    }
    assert.match(full.box.style.cssText, /border-radius:0/, 'still edge to edge, no chrome');
    assert.doesNotMatch(full.box.style.cssText, /background:transparent/, 'never a transparent box');
    assert.equal(full.el.style._props['--ha-card-border-radius'], '0');
    // a real surface, not transparent: a deck mixed from it (cielo's 86%) is near-opaque and
    // pairs with --hv-fg text in either mode; the same colour HA_VARS gives
    // --card-background-color on the box, so a card sees one surface whichever it reads
    assert.equal(full.el.style._props['--ha-card-background'], 'var(--hv-tile)');
    assert.match(hv.HA_VARS, /--card-background-color:var\(--hv-tile\)/);
    assert.equal(tiled.el.style._props['--ha-card-background'], 'transparent', 'a section card tile still shows the tile glass');
    // pane: true — the board's clear-glass pane behind the card (a bare agenda's shade),
    // not the lighter tile glass, and not bare's transparency
    const pane = await render({ kind: 'card', card: CARD, pane: true, size: [2, 2] }, dark);
    assert.match(pane.box.style.cssText, /background-color:var\(--g-pane, transparent\)/, 'pane card: the pane shade');
    assert.match(pane.box.style.cssText, /background-image:var\(--g-pane-sheen, none\)/);
    assert.match(pane.box.style.cssText, /box-shadow:var\(--g-pane-rim, none\)/);
    assert.doesNotMatch(pane.box.style.cssText, /--g-tile/, 'not the tile glass');
  }
});
