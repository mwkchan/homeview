// { type: weather_animation } and background: { weather_aura: true } — the condition → scene
// mapping, the sun's place, config resolution, and that a page renders the aura layer driven by
// a hidden weather tile. The drawing itself is canvas work: drawWeather is exercised against a
// recording stub (it must not throw for any condition), not compared pixel by pixel.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadHomeView, makeHass } from './harness.mjs';

globalThis.CSS = { supports: (p) => /backdrop-filter/.test(p) };
const hv = await loadHomeView();
globalThis.ResizeObserver ??= class { observe() {} disconnect() {} };
const h = makeHass();
const sun = (elevation, azimuth, state) => ({ state: state || (elevation > 0 ? 'above_horizon' : 'below_horizon'),
  attributes: { elevation, azimuth } });

test('weather scene: every HA condition maps to its sky', () => {
  const day = sun(40, 180);
  assert.ok(hv.weatherScene('sunny', day).cloud < 0.2);
  assert.equal(hv.weatherScene('partlycloudy', day).cloud, 0.45);
  assert.ok(hv.weatherScene('cloudy', day).cloud > 0.8);
  assert.equal(hv.weatherScene('rainy', day).rain, 1);
  assert.equal(hv.weatherScene('pouring', day).rain, 2, 'pouring rains harder');
  assert.equal(hv.weatherScene('snowy', day).snow, 1);
  assert.ok(hv.weatherScene('snowy-rainy', day).snow > 0 && hv.weatherScene('snowy-rainy', day).rain > 0, 'sleet is both');
  assert.equal(hv.weatherScene('lightning-rainy', day).lightning, true);
  assert.equal(hv.weatherScene('lightning', day).rain, 0);
  assert.equal(hv.weatherScene('hail', day).hail, 1);
  assert.equal(hv.weatherScene('fog', day).fog, 1);
  assert.equal(hv.weatherScene('windy', day).wind, 1);
  assert.equal(hv.weatherScene('windy-variant', day).wind, 1);
  assert.equal(hv.weatherScene('exceptional', day).lightning, true);
  // unknown / unavailable: a plain cloudy sky, never a throw
  for (const bad of [undefined, null, 'unavailable', 'unknown', '']) {
    const s = hv.weatherScene(bad, day);
    assert.equal(s.condition, 'cloudy', String(bad));
    assert.equal(s.rain + s.snow + s.hail, 0);
  }
  assert.deepEqual(Object.keys(hv.WX_SCENES).sort(),
    ['clear-night', 'cloudy', 'exceptional', 'fog', 'hail', 'lightning', 'lightning-rainy', 'partlycloudy',
      'pouring', 'rainy', 'snowy', 'snowy-rainy', 'sunny', 'windy', 'windy-variant'].sort(),
    'every condition Home Assistant names');
});

test('weather scene: day, night, twilight and the sun\'s place', () => {
  const noon = hv.weatherScene('sunny', sun(55, 180));
  assert.equal(noon.day, true); assert.equal(noon.daylight, 1); assert.equal(noon.stars, false);
  assert.ok(noon.sunX > 0.45 && noon.sunX < 0.55, 'south is the middle');
  assert.ok(noon.sunY < 0.25, 'high sun, high in the tile');
  const morning = hv.weatherScene('sunny', sun(8, 95));
  assert.ok(morning.sunX < 0.3 && morning.sunY > noon.sunY, 'east and low in the morning');
  const evening = hv.weatherScene('sunny', sun(5, 265));
  assert.ok(evening.sunX > 0.75, 'west in the evening');
  const night = hv.weatherScene('clear-night', sun(-25, 350));
  assert.equal(night.day, false); assert.equal(night.daylight, 0); assert.equal(night.stars, true);
  assert.equal(hv.weatherScene('cloudy', sun(-25, 350)).stars, false, 'no stars through cloud');
  const dusk = hv.weatherScene('partlycloudy', sun(-2, 275));
  assert.ok(dusk.daylight > 0 && dusk.daylight < 0.5, 'twilight is between');
  // no sun.sun: the condition and the clock decide
  assert.equal(hv.weatherScene('sunny', null, 720).day, true);
  assert.equal(hv.weatherScene('clear-night', null, 60).day, false);
  assert.ok(hv.weatherScene('sunny', null, 480).sunX < hv.weatherScene('sunny', null, 1080).sunX, 'the sun crosses');
  // sun.sun without elevation/azimuth attributes still works
  assert.equal(hv.weatherScene('rainy', { state: 'below_horizon', attributes: {} }, 60).day, false);
});

test('weather aura: config resolution and the guest rules', () => {
  assert.deepEqual(hv.pageBackground(h, {}, { weather_aura: true }, false),
    { weatherAura: true, entity: 'weather.home', animation: true, veil: undefined }, 'the weather entity is found');
  assert.equal(hv.pageBackground(h, { weather: 'weather.garden' }, { weather_aura: true }, false).entity, 'weather.garden',
    'the dashboard weather: wins over discovery');
  assert.equal(hv.pageBackground(h, {}, { weather_aura: true, entity: 'weather.mine' }, false).entity, 'weather.mine');
  assert.equal(hv.pageBackground(h, {}, { weather_aura: true, animation: false, veil: 0.3 }, false).animation, false);
  assert.equal(hv.pageBackground(h, {}, { weather_aura: true, veil: 0.3 }, false).veil, 0.3);
  // guests get the weather (it is not private), unlike a family photo
  assert.equal(hv.pageBackground(h, {}, { weather_aura: true }, true).weatherAura, true);
  // it wins over a photo source named with it, and photo_aura: false does not block it
  assert.equal(hv.pageBackground(h, {}, { weather_aura: true, photo_aura: true, image: '/local/a.jpg' }, false).weatherAura, true);
  assert.equal(hv.pageBackground(h, {}, { weather_aura: true, photo_aura: false }, false).weatherAura, true);
  assert.equal(hv.pageBackground(h, {}, { weather_aura: false }, false), null);
  assert.match(hv.backgroundNotes({ weather_aura: true, image: '/local/a.jpg' })[0], /the weather wins/);
  assert.match(hv.backgroundNotes({ entity: 'weather.home' })[0], /weather_aura/);
  assert.deepEqual(hv.backgroundNotes({ weather_aura: true, entity: 'weather.home', animation: false, veil: 0.4 }), []);
  assert.equal(hv.weatherEntity(h, {}, null), 'weather.home');
  assert.equal(hv.weatherEntity({ states: {} }, {}, null), null, 'no weather entity: a plain sky');
});

test('weather animation tile: a user tile, entity found, 2x2, no text', () => {
  assert.ok(hv.USER_TILE_TYPES.includes('weather_animation'));
  const m = hv.buildModel(h, {});
  const spec = hv.userTile({ type: 'weather_animation' }, h, m);
  assert.equal(spec.kind, 'weather_animation');
  assert.equal(spec.entity, 'weather.home');
  assert.deepEqual(spec.size, [2, 2]);
  assert.equal(hv.userTile({ type: 'weather_animation', entity: 'weather.mine', size: '3x2', animation: false }, h, m).entity, 'weather.mine');
  const html = hv.R.weather_animation.html(h, spec, null);
  assert.match(html, /class="t wxa"/);
  assert.match(html, /<canvas class="wxa-cv"/);
  assert.doesNotMatch(html, /°|Sunny|weather\.home/, 'no data, no words');
  assert.match(hv.TILE_CSS, /\.t\.wxa \{ padding:0; overflow:hidden;/);
  assert.match(hv.TILE_CSS, /\.wxa-cv \{ position:absolute; inset:0; width:100%; height:100%;/);
});

test('drawWeather: every condition draws without throwing (recording stub)', () => {
  const calls = [];
  const grad = { addColorStop: (...a) => calls.push(['stop', ...a]) };
  const ctx = new Proxy({}, { get: (o, k) => (k === 'createLinearGradient' || k === 'createRadialGradient'
    ? () => grad : (...a) => calls.push([k, ...a])), set: () => true });
  for (const cond of [...Object.keys(hv.WX_SCENES), 'unavailable']) {
    for (const s of [sun(45, 180), sun(-20, 0), sun(0, 270)]) {
      hv.drawWeather(ctx, 480, 300, hv.weatherScene(cond, s), 123456);
      hv.drawWeather(ctx, 200, 400, hv.weatherScene(cond, s), 0, true);   // dimmed, portrait
    }
  }
  assert.ok(calls.some((c) => c[0] === 'fillRect'), 'the sky is painted');
  hv.drawWeather(null, 0, 0, hv.weatherScene('sunny', sun(40, 180)), 0);   // no context: quiet
});

test('weather aura: a page renders the layer, driven by a hidden weather tile', () => {
  const page = new hv.HomeViewPage();
  page.setConfig({ page: 'custom', custom: 0, path: 'heating', order: ['heating'],
    options: { custom_pages: [{ path: 'heating', title: 'Heating', background: { weather_aura: true },
      sections: [{ tiles: [{ type: 'weather_animation', size: '3x2' }] }] }] } });
  page.hass = h;
  const walk = (el) => [el, ...(el.children || []).flatMap(walk)];
  const layers = walk(page._root).filter((c) => c.className === 'pgaura');
  assert.equal(layers.length, 1, 'the aura layer is there');
  const wx = page._tiles.filter((t) => t.spec.kind === 'weather_animation');
  assert.equal(wx.length, 2, 'the visible tile and the hidden aura driver');
  const driver = wx.find((t) => t.spec.aura);
  assert.ok(driver && driver._auraHost === layers[0] && driver._hvFree, 'the driver samples into the layer');
  assert.equal(driver.spec.entity, 'weather.home');
  assert.equal(wx.find((t) => !t.spec.aura).spec.entity, 'weather.home', 'same sky on the tile');

  const classic = new hv.HomeViewPage();
  classic.setConfig({ page: 'custom', custom: 0, path: 'heating', order: ['heating'],
    options: { style: 'classic', custom_pages: [{ path: 'heating', title: 'Heating', background: { weather_aura: true }, sections: [] }] } });
  classic.hass = h;
  assert.equal(walk(classic._root).filter((c) => c.className === 'pgaura').length, 0, 'classic: no layer, as the photo aura');
});
