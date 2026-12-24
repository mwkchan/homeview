// chips: on a custom page (and pages_config.<page>.chips): Home's control chips under any page's
// title, the same list syntax as home.chips, true for Home's own set.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadHomeView, makeHass } from './harness.mjs';

globalThis.CSS = { supports: (p) => /backdrop-filter/.test(p) };
const hv = await loadHomeView();
globalThis.ResizeObserver ??= class { observe() {} disconnect() {} };
const h = makeHass();
const m = hv.buildModel(h, {});

test('pageChips: a list as home.chips, with gaps and objects; false/nothing = none', () => {
  assert.deepEqual(hv.pageChips(h, m, {}, undefined), []);
  assert.deepEqual(hv.pageChips(h, m, {}, false), []);
  const chips = hv.pageChips(h, m, {}, ['lock.front_door', '|', { entity: 'switch.pump_a', label: 'Pump' }]);
  assert.deepEqual(chips.map((c) => c.entity), ['lock.front_door', 'switch.pump_a']);
  assert.equal(chips[0].gapBefore, undefined);
  assert.equal(chips[1].gapBefore, true, "'|' starts a new group");
  assert.equal(chips[1].label, 'Pump');
});

test('pageChips: true is Home\'s chips (home.chips, else automatic, false = none)', () => {
  assert.deepEqual(hv.pageChips(h, m, { home: { chips: ['lock.front_door'] } }, true).map((c) => c.entity), ['lock.front_door']);
  assert.deepEqual(hv.pageChips(h, m, { home: { chips: false } }, true), []);
  const auto = hv.pageChips(h, m, {}, true).map((c) => c.entity);
  assert.deepEqual(auto, hv.chipsAuto(h, m).map((c) => c.entity));
  assert.ok(auto.includes('lock.front_door'), 'the automatic set (locks, garage, alarm, water)');
});

const page = (config) => { const p = new hv.HomeViewPage(); p.setConfig(config); p.hass = h; return p; };
const chipCount = (p) => (p._head.innerHTML.match(/data-chip=/g) || []).length;

test('chips render under a custom page\'s title, and on a built-in page via pages_config', () => {
  const custom = page({ page: 'custom', custom: 0, path: 'heating', order: ['heating'],
    options: { custom_pages: [{ path: 'heating', title: 'Heating', chips: ['lock.front_door', '|', 'switch.pump_a'], sections: [] }] } });
  assert.equal(chipCount(custom), 2);
  assert.match(custom._head.innerHTML, /class="chips"/);
  assert.match(custom._head.innerHTML, /chp[^"]* gap/, 'the gap group is kept');

  const home = page({ page: 'home', path: 'home', order: ['home'],
    options: { pages_config: { home: { chips: true } }, home: { chips: ['lock.front_door', 'cover.garage_door'] } } });
  assert.equal(chipCount(home), 2, 'pages_config.<page>.chips, true = Home\'s chips');

  const none = page({ page: 'custom', custom: 0, path: 'plain', order: ['plain'],
    options: { custom_pages: [{ path: 'plain', title: 'Plain', sections: [] }] } });
  assert.equal(chipCount(none), 0, 'no chips key: as before');

  const off = page({ page: 'custom', custom: 0, path: 'off', order: ['off'],
    options: { custom_pages: [{ path: 'off', title: 'Off', chips: false, sections: [] }] } });
  assert.equal(chipCount(off), 0);
});

test('chips in the guest view: the house controls stay, as on Home', () => {
  const guestH = makeHass({ extra: { 'input_boolean.guests': { state: 'on' } } });
  const p = new hv.HomeViewPage();
  p.setConfig({ page: 'custom', custom: 0, path: 'heating', order: ['heating'],
    options: { guest: 'input_boolean.guests',
      custom_pages: [{ path: 'heating', title: 'Heating', chips: ['lock.front_door'], sections: [] }] } });
  p.hass = guestH;
  assert.equal(chipCount(p), 1, 'chips stay for guests, like Home\'s');
});
