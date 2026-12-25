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

test('chipList: a shortcut chip needs no entity, but its tap must name a page', () => {
  const chips = hv.chipList([{ icon: 'mdi:radiator', label: 'Heating', tap: 'heating' }, '|',
    { icon: 'mdi:radiator', label: 'Nowhere' }, { label: 'Details', tap: 'more-info' }, 'lock.front_door']);
  assert.deepEqual(chips.map((c) => c.entity || c.tap), ['heating', 'lock.front_door'],
    'entity-less chips without a page to open are left out');
  assert.equal(chips[1].gapBefore, true, "the gap moves to the next chip that shows");
  assert.deepEqual(hv.chipLook(h, chips[0]), { cls: '', word: '' }, 'a shortcut is plain, not "not found"');
  assert.equal(hv.chipLook(h, { tap: 'heating', color: 'climate' }).color, hv.HV_TONES.cool, 'color: lights it');
});

test('chipTap: tap: / hold: a page opens it (entity or not); the defaults stay', async () => {
  const opened = [];
  const node = { dispatchEvent: (e) => opened.push(e.detail?.entityId) };
  const go = async (c, kind) => { history.pushed.length = 0; opened.length = 0; h._sent.length = 0;
    await hv.chipTap(h, c, node, kind); return history.pushed.slice(); };
  // an entity chip whose tap opens a page instead of switching; its hold is still the details
  assert.deepEqual(await go({ entity: 'lock.front_door', tap: 'security' }), [['push', '/test-dash/security']]);
  assert.deepEqual(h._sent, [], 'nothing switched');
  assert.deepEqual(await go({ entity: 'lock.front_door', tap: 'security' }, 'hold'), []);
  assert.deepEqual(opened, ['lock.front_door'], 'hold = details, as before');
  // the other way round: tap switches, hold opens the page
  assert.deepEqual(await go({ entity: 'switch.pump_a', hold: 'pond' }, 'hold'), [['push', '/test-dash/pond']]);
  assert.deepEqual(await go({ entity: 'switch.pump_a', hold: 'pond' }), []);
  assert.deepEqual(h._sent.map((s) => `${s.domain}.${s.service}`), ['homeassistant.toggle']);
  // a shortcut chip: no entity at all; a leading / is another dashboard
  assert.deepEqual(await go({ icon: 'mdi:radiator', label: 'Heating', tap: 'heating' }), [['push', '/test-dash/heating']]);
  assert.deepEqual(await go({ tap: '/other-dash/heating' }), [['push', '/other-dash/heating']]);
  assert.deepEqual(await go({ icon: 'mdi:radiator', tap: 'heating' }, 'hold'), [], 'its hold does nothing');
  // a page named for the press wins over the alarm panel and the offline details
  const alarmH = makeHass({ extra: { 'alarm_control_panel.house': { state: 'armed_away' } } });
  history.pushed.length = 0;
  await hv.chipTap(alarmH, { entity: 'alarm_control_panel.house', tap: 'security' }, node);
  assert.deepEqual(history.pushed, [['push', '/test-dash/security']]);
  assert.deepEqual(await go({ entity: 'switch.pump_b', tap: 'pond' }), [['push', '/test-dash/pond']],
    'offline (pump_b is unavailable): the page still opens');
  // more-info / none / toggle written out, and the old defaults
  assert.deepEqual(await go({ entity: 'switch.pump_a', tap: 'more-info' }), []);
  assert.deepEqual(opened, ['switch.pump_a']);
  assert.deepEqual(await go({ entity: 'switch.pump_a', tap: 'none', hold: 'none' }), []);
  assert.deepEqual(h._sent, []);
  assert.deepEqual(await go({ entity: 'switch.pump_a', tap: 'more-info', hold: 'toggle' }, 'hold'), []);
  assert.deepEqual(h._sent.map((s) => `${s.domain}.${s.service}`), ['homeassistant.toggle'], 'hold: toggle switches');
});

test('a shortcut chip renders beside entity chips, with its icon and label', () => {
  const p = page({ page: 'home', path: 'home', order: ['home'],
    options: { home: { chips: [{ icon: 'mdi:radiator', label: 'Heating', tap: 'heating' },
      { entity: 'switch.pump_a', tap: 'pond' }] } } });
  assert.equal(chipCount(p), 2);
  assert.match(p._head.innerHTML, /data-i="mdi:radiator"/);
  assert.match(p._head.innerHTML, />Heating<\/b>/);
  assert.doesNotMatch(p._head.innerHTML, /aria-pressed/, 'neither tap switches, so neither is a toggle button');
});

test('chipLook: ok: / alert: colour a chip by state (a sensor that is never "on")', () => {
  const tariff = (state) => makeHass({ extra: { 'sensor.off_peak': { state } } });
  const chip = { entity: 'sensor.off_peak', icon: 'mdi:lightning-bolt', tap: 'charge',
    ok: ['Off-Peak'], alert: ['Peak'] };
  assert.deepEqual(hv.chipLook(tariff('Off-Peak'), chip), { cls: 'ok', word: '' }, 'green off-peak');
  assert.deepEqual(hv.chipLook(tariff('Peak'), chip), { cls: 'alert', word: '' }, 'filled red at peak, no word');
  assert.deepEqual(hv.chipLook(tariff('Shoulder'), chip), { cls: '', word: '' }, 'another state: plain, as before');
  assert.equal(hv.chipLook(tariff('unavailable'), chip).word, 'Offline', 'offline still amber, never green/red');
  // a single state need not be a list, and named states win over the domain rules
  assert.equal(hv.chipLook(tariff('Peak'), { ...chip, alert: 'Peak' }).cls, 'alert');
  assert.equal(hv.chipLook(h, { entity: 'lock.front_door', alert: ['locked'] }).cls, 'alert',
    'a named state wins over locked = green');
  assert.equal(hv.chipLook(h, { entity: 'switch.pump_a' }).cls, 'on', 'no ok/alert: as before');
});
