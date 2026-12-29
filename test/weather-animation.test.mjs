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

test('sky palette: the sunset ramp, by sun elevation', () => {
  const noon = hv.skyPalette(40, 1);
  assert.ok(noon.top[2] > noon.top[0] && noon.warm === 0, 'a plain blue day, no fire in it');
  const sunset = hv.skyPalette(-0.5, 0.34);
  assert.ok(sunset.horizon[0] > 230 && sunset.horizon[1] < 160 && sunset.horizon[2] < 100,
    'red-orange at the horizon as the sun sets');
  assert.ok(sunset.top[2] > sunset.top[0] && sunset.top[0] > 40, 'purple at the zenith');
  assert.ok(sunset.warm > 0.9, 'full sunset fire at the horizon');
  const golden = hv.skyPalette(4, 0.63);
  assert.ok(golden.low[0] > 230 && golden.low[1] > 130, 'golden hour before it');
  const twilight = hv.skyPalette(-3, 0.19);
  assert.ok(twilight.mid[0] > twilight.mid[1] * 1.5 && twilight.mid[2] > twilight.mid[1] * 1.5
    && twilight.horizon[0] > 200,
    'magenta civil twilight after it');
  const blueHour = hv.skyPalette(-6, 0);
  assert.ok(blueHour.top[2] > blueHour.top[0] && blueHour.horizon[0] > blueHour.horizon[2],
    'the blue hour keeps a last band of colour');
  const night = hv.skyPalette(-25, 0);
  assert.deepEqual(night.top, [7, 12, 38], 'deep night is the old night sky');
  assert.equal(night.warm, 0);
  // the ramp is continuous: neighbouring elevations never jump
  for (let e = 14; e > -14; e -= 0.5) {
    const a = hv.skyPalette(e, 0), b = hv.skyPalette(e - 0.5, 0);
    for (const stop of ['top', 'mid', 'low', 'horizon']) {
      for (let j = 0; j < 3; j++) assert.ok(Math.abs(a[stop][j] - b[stop][j]) < 30,
        `${stop} jumps at elevation ${e}`);
    }
  }
  // no elevation: the daylight blend, no fire
  const fallback = hv.skyPalette(null, 1);
  assert.deepEqual(fallback.top, [44, 116, 196]);
  assert.equal(fallback.warm, 0);
});

test('moon phase: from its elongation from the sun, lit side by hemisphere', () => {
  // against the almanac: new 2025-01-29, full 2025-02-12, and Christmas Eve 2026 just past full
  const newMoon = hv.moonPhase(Date.UTC(2025, 0, 29, 12, 36));
  assert.ok(newMoon.illum < 0.01 && newMoon.phase < 0.01, 'a real new moon: dark, with the sun');
  const fullMoon = hv.moonPhase(Date.UTC(2025, 1, 12, 13, 53));
  assert.ok(fullMoon.illum > 0.99 && Math.abs(fullMoon.phase - 0.5) < 0.01, 'a real full moon: opposite the sun');
  const eve = hv.moonPhase(Date.UTC(2026, 11, 24, 22, 0));
  assert.ok(eve.illum > 0.98 && !eve.waxing, '2026-12-24: a waning gibbous, near full');
  // a week either side of new: crescents, waxing before full and waning after it
  const waxing = hv.moonPhase(Date.UTC(2025, 1, 5, 12, 0));
  assert.ok(waxing.waxing && waxing.illum > 0.4 && waxing.illum < 0.65, 'toward first quarter');
  const waning = hv.moonPhase(Date.UTC(2025, 1, 20, 12, 0));
  assert.ok(!waning.waxing && waning.illum > 0.35 && waning.illum < 0.6, 'toward last quarter');
  // the scene carries it, and the southern hemisphere lights the other side
  const night = sun(-25, 350), t = Date.UTC(2025, 1, 5, 12, 0);
  assert.equal(hv.weatherScene('clear-night', night, 60, t, 51.5).moon.south, false);
  assert.equal(hv.weatherScene('clear-night', night, 60, t, -33.9).moon.south, true);
  assert.equal(hv.weatherScene('clear-night', night, 60, t).moon.south, false, 'no latitude: northern');
  assert.ok(Math.abs(hv.weatherScene('clear-night', night, 60, t, 51.5).moon.illum - waxing.illum) < 1e-9);
});

test('moon position: rise, set and place beside the sun follow the astronomy', () => {
  const london = [51.5, -0.12];
  // London, 27 Dec 2026: moonset 10:28 in the WNW, moonrise 20:42 in the ENE (almanac times)
  const setting = hv.moonPosition(Date.UTC(2026, 11, 27, 10, 28), ...london);
  assert.ok(Math.abs(setting.elevation) < 0.3 && setting.azimuth > 285 && setting.azimuth < 300,
    `setting on the horizon in the WNW (${setting.elevation.toFixed(2)}°, ${setting.azimuth.toFixed(0)}°)`);
  const rising = hv.moonPosition(Date.UTC(2026, 11, 27, 20, 42), ...london);
  assert.ok(Math.abs(rising.elevation) < 0.3 && rising.azimuth > 65 && rising.azimuth < 80,
    `rising on the horizon in the ENE (${rising.elevation.toFixed(2)}°, ${rising.azimuth.toFixed(0)}°)`);
  const midday = hv.moonPosition(Date.UTC(2026, 11, 27, 11, 37), ...london);
  assert.ok(midday.elevation < -8, 'well below the horizon by late morning');
  const midnight = hv.moonPosition(Date.UTC(2026, 11, 28, 0, 0), ...london);
  assert.ok(midnight.elevation > 25 && midnight.azimuth > 100 && midnight.azimuth < 120,
    'climbed into the ESE by midnight');
  assert.equal(hv.moonPosition(Date.UTC(2026, 11, 27), 51.5), null, 'no longitude: no position');
  assert.equal(hv.moonPosition(Date.UTC(2026, 11, 27), 999, 0), null, 'an impossible latitude: no position');

  // in the scene: absent while down, low in the east at moonrise, crossing east to west
  const down = hv.weatherScene('sunny', sun(14, 174), 697, Date.UTC(2026, 11, 27, 11, 37), ...london);
  assert.equal(down.moon.up, false); assert.equal(down.moon.alpha, 0, 'no moon drawn while it is down');
  assert.ok(down.sun.alpha > 0, 'the sun is up instead');
  const rise = hv.weatherScene('clear-night', sun(-35, 300), 1242, Date.UTC(2026, 11, 27, 20, 42), ...london);
  assert.ok(rise.moon.up && rise.moon.alpha > 0 && rise.moon.alpha < 0.6, 'fading in through the horizon');
  assert.ok(rise.moon.x < 0.25 && rise.moon.y > 0.7, 'low in the east at moonrise');
  assert.equal(rise.sun.alpha, 0, 'and no sun drawn at night');
  const later = hv.weatherScene('clear-night', sun(-55, 330), 1380, Date.UTC(2026, 11, 27, 23, 0), ...london);
  assert.ok(later.moon.x > rise.moon.x && later.moon.y < rise.moon.y, 'crossing toward the south and climbing');
  assert.equal(later.moon.alpha, 1, 'plain once well up at night');

  // both up together the next morning: sun low in the ESE, waning moon high in the WSW,
  // pale against the daylight, bright limb turned back toward the sun (to the left)
  const both = hv.weatherScene('sunny', sun(1, 128), 489, Date.UTC(2026, 11, 28, 8, 9), ...london);
  assert.ok(both.sun.alpha > 0 && both.moon.alpha > 0, 'sun and moon drawn together');
  assert.ok(both.moon.x > both.sun.x + 0.25 && both.moon.y < both.sun.y, 'the moon west of and above the sun');
  assert.ok(both.moon.alpha < 1, 'pale against the bright sky');
  const noon = hv.weatherScene('sunny', sun(25, 180), 720, Date.UTC(2026, 11, 28, 8, 9), ...london);
  assert.ok(noon.moon.alpha < 0.3, 'in full daylight only a faint disc, never a second sun');
  assert.ok(Math.cos(both.moon.angle) < -0.9, 'bright limb facing the sun, not standing upright');
  // and drawing that scene really puts two discs in the sky, the moon turned to the sun
  const calls = [], grad = { addColorStop: () => {} };
  const ctx = new Proxy({}, { get: (o, k) => (k === 'createLinearGradient' || k === 'createRadialGradient'
    ? () => grad : (...a) => calls.push([k, ...a])), set: () => true });
  hv.drawWeather(ctx, 600, 400, { ...both, cloud: 0, stars: false }, 0);
  const discs = calls.filter((c) => c[0] === 'arc' && Math.abs(c[3] - 400 * 0.085) < 1e-9);
  assert.ok(discs.length >= 3, 'sun disc, moon earthshine and lit limb');
  assert.ok(calls.some((c) => c[0] === 'rotate'), 'the moon is turned toward the sun');

  // the southern sky faces north: east is to the right, west to the left
  const southSun = (az) => hv.weatherScene('sunny', sun(30, az), 720, Date.UTC(2026, 0, 1), -33.9, 151.2).sunX;
  assert.ok(southSun(90) > 0.7 && Math.abs(southSun(0) - 0.5) < 0.01 && southSun(270) < 0.3,
    'east right, north middle, west left');
});

test('drawWeather: the moon\'s terminator follows the phase', () => {
  // record the lit path: the outer arc (which limb) and the terminator ellipse (width, bulge)
  const lit = (phase, south = false) => {
    const calls = [];
    const grad = { addColorStop: () => {} };
    const ctx = new Proxy({}, { get: (o, k) => (k === 'createLinearGradient' || k === 'createRadialGradient'
      ? () => grad : (...a) => calls.push([k, ...a])), set: () => true });
    const scene = { ...hv.weatherScene('clear-night', sun(-25, 350), 60, Date.UTC(2026, 0, 1), south ? -33.9 : 51.5),
      cloud: 0, stars: false,
      moon: { phase, illum: (1 - Math.cos(phase * 2 * Math.PI)) / 2, waxing: phase < 0.5, south } };
    hv.drawWeather(ctx, 400, 400, scene, 0);
    const sr = 400 * 0.085;
    const arc = calls.find((c) => c[0] === 'arc' && Math.abs(c[3] - sr) < 1e-9 && c[4] < 0);
    const term = calls.find((c) => c[0] === 'ellipse');
    return { arcAnti: arc[6], termRx: term[3] / sr, termAnti: term[8] };
  };
  // northern: waxing lights the right limb, waning the left
  assert.equal(lit(0.125).arcAnti, false, 'waxing crescent: round the right limb');
  assert.equal(lit(0.875).arcAnti, true, 'waning crescent: round the left limb');
  // the terminator bulges into the lit side for a crescent, the dark for a gibbous moon
  assert.equal(lit(0.125).termAnti, true, 'waxing crescent: terminator through the right');
  assert.equal(lit(0.375).termAnti, false, 'waxing gibbous: terminator through the left');
  assert.equal(lit(0.625).termAnti, true, 'waning gibbous: terminator through the right');
  assert.equal(lit(0.875).termAnti, false, 'waning crescent: terminator through the left');
  // its width is the phase cosine: the full disc at new/full, a straight line at the quarters
  assert.ok(lit(0).termRx > 0.99 && lit(0.5).termRx > 0.99, 'new and full: terminator at the limb');
  assert.ok(lit(0.25).termRx < 0.01 && lit(0.75).termRx < 0.01, 'quarters: a straight terminator');
  assert.ok(Math.abs(lit(0.125).termRx - Math.SQRT1_2) < 0.01, 'in between: |cos| of the phase');
  // southern: mirrored — a waxing crescent lights the left
  assert.equal(lit(0.125, true).arcAnti, true, 'southern waxing: round the left limb');
  assert.equal(lit(0.125, true).termAnti, false, 'southern waxing crescent: terminator through the left');
  assert.equal(lit(0.625, true).arcAnti, false, 'southern waning: round the right limb');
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

test('weather aura blur: config resolution, validation and the admin notes', () => {
  // absent: no blur key at all, so the sampled wash is exactly as before
  assert.equal('blur' in hv.pageBackground(h, {}, { weather_aura: true }, false), false);
  assert.equal(hv.pageBackground(h, {}, { weather_aura: true, blur: 12 }, false).blur, 12);
  assert.equal(hv.pageBackground(h, {}, { weather_aura: true, blur: 0 }, false).blur, 0, '0 is the sharp animation');
  assert.equal(hv.pageBackground(h, {}, { weather_aura: true, blur: 60 }, false).blur, 60);
  assert.equal(hv.pageBackground(h, {}, { weather_aura: true, blur: 12, animation: false, veil: 0.3 }, true).blur, 12,
    'guests, a still sky and a veil all keep the blur');
  for (const bad of [-1, 61, '12', true, NaN, null]) {
    assert.equal('blur' in hv.pageBackground(h, {}, { weather_aura: true, blur: bad }, false), false,
      `blur: ${String(bad)} falls back to the sampled wash`);
    assert.match(hv.backgroundNotes({ weather_aura: true, blur: bad })[0], /blur: is pixels, 0 to 60/);
  }
  assert.deepEqual(hv.backgroundNotes({ weather_aura: true, blur: 0 }), []);
  assert.deepEqual(hv.backgroundNotes({ weather_aura: true, blur: 12, entity: 'weather.home', animation: false, veil: 0.4 }), []);
  // the photo aura keeps its own blur: naming one there is noted, and changes nothing
  assert.match(hv.backgroundNotes({ photo_aura: true, blur: 12 })[0], /weather_aura: blur/);
  assert.equal('blur' in (hv.pageBackground(h, { widgets: { slideshow: 'samples' } }, { photo_aura: true, blur: 12 }, false) || {}), false);
});

test('weather aura blur: the live animation in the layer, overscanned and veiled', () => {
  const walk = (el) => [el, ...(el.children || []).flatMap(walk)];
  const pageWith = (bg, extra = {}) => {
    const page = new hv.HomeViewPage();
    page.setConfig({ page: 'custom', custom: 0, path: 'heating', order: ['heating'],
      options: { ...extra, custom_pages: [{ path: 'heating', title: 'Heating', background: bg, sections: [] }] } });
    page.hass = h;
    return page;
  };
  const blurred = pageWith({ weather_aura: true, blur: 12, veil: 0.3 });
  const layer = walk(blurred._root).find((c) => c.className === 'pgaura');
  assert.ok(layer, 'the aura layer is there');
  const live = blurred._tiles.find((t) => t.spec.kind === 'weather_animation');
  assert.equal(live.spec.auraBlur, 12);
  assert.equal(live.className, 'pgaura-live');
  assert.equal(live.parentElement, layer, 'the animation sits in the layer, under the veil');
  assert.equal(live._auraHost, undefined, 'nothing samples it: it is the background');
  assert.equal(live.style.filter, 'blur(12px)');
  assert.equal(live.style._props['--hv-pg-blur'], '12px', 'the overscan follows the blur');
  assert.equal(layer.style._props['--hv-pg-veil'], 'rgb(255 255 255 / 0.3)', 'the veil still applies');
  assert.match(hv.R.weather_animation.html(h, live.spec, null), /class="t wxa wxa-live"/, 'square, no lift or rim');
  assert.match(hv.PAGE_CSS, /\.pgaura-live \{ position:absolute; inset:calc\(var\(--hv-pg-blur, 0px\) \* -2 - 6px\);/);
  assert.match(hv.TILE_CSS, /\.t\.wxa\.wxa-live \{ border-radius:0; box-shadow:none; \}/);

  const sharp = pageWith({ weather_aura: true, blur: 0 });
  const sharpTile = sharp._tiles.find((t) => t.spec.kind === 'weather_animation');
  assert.equal(sharpTile.spec.auraBlur, 0);
  assert.equal(sharpTile.className, 'pgaura-live', 'blur: 0 is still the live animation');
  assert.equal(sharpTile.style.filter, undefined, 'no filter to pay for when sharp');

  // no blur: the sampled wash, driven off screen exactly as before
  const sampled = pageWith({ weather_aura: true });
  const driver = sampled._tiles.find((t) => t.spec.kind === 'weather_animation');
  assert.equal(driver.spec.auraBlur, undefined);
  assert.equal(driver.className, 'pgaura-tile');
  assert.ok(driver._auraHost, 'the driver samples into the layer');
  assert.doesNotMatch(hv.R.weather_animation.html(h, driver.spec, null), /wxa-live/);

  // the gating is the aura's, blur or not: classic has no layer
  const classic = pageWith({ weather_aura: true, blur: 12 }, { style: 'classic' });
  assert.equal(walk(classic._root).filter((c) => c.className === 'pgaura').length, 0, 'classic: no layer');

  // but the night face keeps the weather sky (dimmed), live or sampled — that is when the
  // moon crosses it — while a photo aura still goes off there
  const nightH = makeHass({ extra: { 'input_boolean.night_mode': { state: 'on' } } });
  const nightPage = (bg) => {
    const page = new hv.HomeViewPage();
    page.setConfig({ page: 'custom', custom: 0, path: 'heating', order: ['heating'],
      options: { night: 'input_boolean.night_mode',
        custom_pages: [{ path: 'heating', title: 'Heating', background: bg, sections: [] }] } });
    page.hass = nightH;
    return page;
  };
  for (const bg of [{ weather_aura: true, blur: 12 }, { weather_aura: true }]) {
    const page = nightPage(bg);
    assert.equal(walk(page._root).filter((c) => c.className === 'pgaura').length, 1,
      `night: the weather aura stays (${JSON.stringify(bg)})`);
    const tile = page._tiles.find((t) => t.spec.kind === 'weather_animation');
    assert.equal(tile.spec.night, true, 'and it is dimmed for the night face');
  }
  const photo = nightPage({ photo_aura: true, slideshow: 'samples' });
  assert.equal(walk(photo._root).filter((c) => c.className === 'pgaura').length, 0,
    'night: the photo aura still goes off');
  const off = nightPage({ weather_aura: true, blur: 12 });
  off.setConfig({ page: 'custom', custom: 0, path: 'heating', order: ['heating'],
    options: { night: 'input_boolean.night_mode', glass: { photo_aura: false },
      custom_pages: [{ path: 'heating', title: 'Heating', background: { weather_aura: true, blur: 12 }, sections: [] }] } });
  off.hass = nightH;
  assert.equal(walk(off._root).filter((c) => c.className === 'pgaura').length, 0,
    'glass.photo_aura: false still turns it off');
});
