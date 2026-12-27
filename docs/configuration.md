# HomeView configuration reference

Everything HomeView can be told, in one place: the looks, night and the guest view, making it yours, your own
tiles and pages, every option (generated from `schema/options.json`), power outages, colours, taps and using a
page as a card. Install and the first dashboard: the [README](../README.md).

## Contents

[Full screen (kiosk mode)](#full-screen-kiosk-mode) · [Screensaver and cycling pages](#screensaver-and-cycling-pages) · [Look: glass or classic](#look-glass-or-classic) · [Night](#night) · [Guest view](#guest-view) · [Make it yours](#make-it-yours) · [Your own tiles, cards and pages](#your-own-tiles-cards-and-pages) · [All options](#all-options) · [Power outages](#power-outages) · [Colours](#colours) · [Taps](#taps) · [Using a single page as a card](#using-a-single-page-as-a-card)

## Full screen (kiosk mode)

HomeView opens **full screen**: Home Assistant's header and sidebar are hidden, and so is the
page bar — move between pages by swiping (or with the ← / → keys). **Page dots** at the bottom show
there are other pages and which one you're on: tap a dot to go there, tap the current one (on a phone:
the dots) for the pages by name. A page's name shows for a moment when you arrive; on Widgets the dots
fade out after a few seconds without a touch. `page_dots: false` turns them off. Tap the round **Menu** icon
in front of the Home page's title (it's on Home only, for a clean look elsewhere) and Home Assistant's
sidebar and HomeView's page bar come back (HA's own header stays hidden: its tabs would repeat the
page bar). On phones and iPads the sidebar opens in the same tap, and the page bar has a button to
open it again.
Leave HomeView for another dashboard and the header and sidebar come back by themselves.

- The round **Menu** icon brings the sidebar and header back until the page is
  reloaded or the app reopened — HomeView always opens full screen. Tap it again (now a
  full-screen icon) to hide them.
- Add `?kiosk=off` to the URL to open with them shown.
- `kiosk_chip: false` hides the chip, so nobody leaves full screen by accident.
- On the Widgets page a small **full-screen button** in the bottom-right corner hides the browser's
  own bars too. It shows only where the browser can do that and isn't already: not in Fully Kiosk or
  another app's built-in browser, not on an iPhone (Safari can't), not in a home-screen web app; it
  fades with the page dots. `fullscreen_button: false` hides it.
- `kiosk: false` turns full screen off for everyone (HA's normal header and tabs).

No other kiosk card is needed. (If you use [kiosk-mode](https://github.com/NemesisRE/kiosk-mode)
already, set `kiosk: false` so the two don't fight.)

## Screensaver and cycling pages

After a while without a touch, a wall tablet shows a big clock (the default), opens one page, or shows
several pages in turn:

```yaml
screensaver: auto                       # the clock after 2 minutes, on touch tablets (the default)
screensaver: widgets                    # Widgets instead of the clock
screensaver:                            # these pages in turn
  cycle: [widgets, cameras, energy]     # in this order, then from the first again
  idle: 120                             # seconds without a touch before it starts
  every: 30                             # seconds on each page (at least 10)
screensaver: [widgets, cameras, energy] # the same, with idle 120 and every 30
```

- **Stopping.** A touch, a key or the mouse stops it on the page it's on. There's no overlay to close: the
  page works at once. The wait then starts again. Anything else that changes the page (a link, an
  automation) stops it too.
- **Holding.** While a pop-up, Home Assistant's dialog or a full-screen camera or video is open, or the screen
  is off, it stays where it is; that page gets its full time once it's closed.
- **Which pages.** The pages of the page bar and pop-up pages (`pages_config.<page>.popup`), by name:
  `widgets`, `home`, `living`, `energy`, `cameras`, `member-alex`, a page of your own by its `path`. A page a
  screen doesn't have (another login's, or one hidden while guests are here) is skipped there. A name that
  isn't a page of the dashboard gets a note on the page that only admins see.
- **At night** (`night:`) it opens the first page and stays there: no bright page changes in a dark room.
- **Which screens.** Touch tablets (a touch screen at least 600 px on its shorter side), not phones or
  computers. For a TV or a computer showing the dashboard, name its login:
  `screens: [person.hall_display]` (a person entity or a login's name). Then it runs for those logins on any
  kind of screen, and for no one else.
- **Where it starts.** On every page but Cameras (unless Cameras is one of the pages it opens), or only on the
  pages in `pages:`. Once it runs, it goes through all of its pages.

Each step is the same page change as a swipe, with the address replaced: the browser's Back doesn't step
back through the cycle.

## Look: glass or classic

Since 0.10, HomeView is in **glass** (Apple's Liquid Glass): tiles and controls are translucent materials
over a soft wallpaper in each page's colours, lit tiles glow in their colour, and the page dots, the ✕ and
the dimmed page behind a pop-up use a live blur. The wallpaper carries the blur, so tiles cost no more than
before: only those few floating parts blur live, and none at night or in edit mode.

**To keep the look you had before 0.10, set `style: classic`** (in YAML, or Look → Classic in the settings).

`style:` can also be an entity, for a switch on a page: `style: input_select.dashboard_look` with the options
Glass and Classic (any case; any other state, unknown or unavailable means glass). The pages change look as
soon as it changes, without reloading.

Which look a screen gets, first match wins: that screen's own **Look on this screen** (settings, saved in its
browser) → `style:` (fixed or the entity's state; glass if not set), with `glass.screens` keeping glass to the
logins listed. Within glass, **Reduce transparency** (the screen's switch or the system's) makes surfaces
solid.

```yaml
style: glass            # glass (default) | classic
glass:                  # optional
  live_blur: auto       # auto: on, wall tablets included | false: no live blur at all
  photo_aura: true      # Widgets: the photo's colours behind the clock (off at night)
  wallpaper: aura       # aura | plain (the classic gradient behind the glass)
  screens: [person.wall_tablet]   # only these logins get glass
```

- **Reduce transparency.** Each screen can turn it on for itself: settings → *Reduce transparency on this
  screen* (saved in that browser). Glass then keeps its shapes with solid surfaces and no blur. Use it on an
  iPhone or iPad: Safari doesn't pass the system's Reduce Transparency on to web pages. Android and desktop
  browsers that do (`prefers-reduced-transparency`) get it automatically, and *Increase contrast* /
  high-contrast modes get solid surfaces with a visible edge.
- **Contrast.** Every text and icon colour is checked over every page colour, in light, dark and night,
  as if there were no blur at all (WCAG AA: 4.5 : 1 for text, 3 : 1 for icons).

## Night

A wall tablet shouldn't light up a dark hallway. With `night:` HomeView changes its face at night:

- the dark look in warm, quiet colours on every page (whatever the theme), Home Assistant cards on
  the page included;
- photos and camera stills dimmed;
- the screensaver black, with a dim warm clock and no seconds hand;
- on Widgets, **Tonight** instead of Up next: the alarm, "All locked" or what's unlocked, "All
  closed" or what's open, and tomorrow's first event.

```yaml
night: input_boolean.night_mode            # night while it's on (any entity: on = night)
night: auto                                # the sun is down and it's 9 pm or later
night: { from: '21:30', to: '06:30' }      # every day between those times
```

The tablet's own screen brightness is the tablet's (e.g. a kiosk browser's schedule); HomeView only
changes what it draws. With *reduce motion* set on the device, the screensaver's hands move once a
minute, on the minute, and it appears without fading in.

## Guest view

When guests are over, a shared screen (the wall tablet in the hall) can show the house without the
family: switch on a helper and HomeView hides

- the person pages, *People*, *Cameras* and admin-only pages — out of the swipe order, the page dots
  and the page bar (a link to one goes to Home), and a title's hold that opens one does nothing;
- the people under Home's title, and every camera, person and calendar tile (Home's camera and next
  event included);
- on Widgets, the agenda (the photo takes its place) and tomorrow's event on *Tonight*; the photos are
  the sample photos instead of yours, unless you give it a folder of its own.

The house's controls, scenes, weather and the Energy pill stay. A small **Guest** label by the title
says why things are missing (tap it). Admins' screens never change, unless you name them.

```yaml
guest: input_boolean.guests_here                  # guest view while it's on, on every screen but admins'
guest:
  entity: input_boolean.guests_here
  screens: [person.wall_tablet, Kitchen iPad]   # only these logins (person or login name; admins too)
  hide: [media]                             # more pages to hide
  slideshow: media-source://media_source/local/Guests   # the photos on Widgets (false: none)
guest: { screens: [Guest iPad] }            # no entity: that login always shows the guest view
```

Like `access`, this hides; it doesn't secure: anyone who knows the address of a page can still open
it while logged in.

## Make it yours

There are three ways to change HomeView. They all edit the same settings, so you can mix them.

### 1. On the dashboard (double-tap the title)

The quickest way, for the tiles you see. Admins **double-tap the page title** (on Home: "Home" or
your home's name). There's no button for it, so the header stays clean. Every tile then shows its
buttons:

| Button | What it does |
|---|---|
| ★ | Put the tile on the Home page (or take it off). Filled = it's on Home |
| ⤢ | Change the size: 1×1 → 2×1 → 3×1 → 2×2. In a room's lists too (a size two rows tall shows as a full tile) |
| ✎ | Rename the tile (empty = the automatic name) |
| ◇ | Change the icon (Home Assistant's icon picker; **Automatic** = the entity's own icon) |
| ⊖ | Living, a person's page, a room's page: take the tile off this room (saved as the room's `entities:` list) |
| 👁 | Hide it everywhere. While you edit, a hidden tile stays in its place, faded — tap the eye again to show it. It leaves the page when you tap **Done** |
| 🎨 | Rooms and a person's room summary: change the room's colour (it tints that person's page too) |
| ⋯ | A room's lists (one row per device): the same actions, in a sheet |

**+ Add** (a dashed tile on Living, a person's page and a room's page, in edit mode): search
Home Assistant's devices and entities and add one to that room. That's how a device whose area
comes from its device, or one past the first few, gets a tile, e.g. a TV on a child's page.
A room you've added or removed tiles in keeps that list (`rooms.<area>.entities`); a person's page
shows it too.

**Move tiles:** drag a favourite on Home, or a device tile in a room (Living, a person's page, a
room's page), to a new place. With a mouse, just drag; on a touch screen, hold the tile a moment,
then drag (a quick swipe still scrolls the page). The new order is saved as `home.favorites` or the
room's `entities:` list.

**Favourites:** the dashed **+ Add a favourite** tile after Home's favourites searches any entity
and adds it; the filled ★ on a favourite takes it off.

**The Warnings pill** shows in edit mode even when nothing is wrong ("Warnings · 4", or
"+ Warnings"). Tap it (without dragging) to list the warnings: change each one's level (Critical /
Notice) or remove it, and **+ Add** one from any entity. A switch or plug warns when it isn't on, with
its power reading in the pop-up; a leak, smoke or problem sensor warns when it's on. Saved as
`warnings:`.

**Drag a pill or chip** to move it (they wiggle in edit mode; a tap doesn't act while you edit).
The new order is saved as `pills:` or `home.chips:`. A custom page's own pill (e.g. Pond) can move
too: it's saved as `{ page_pill: pond }`, and its look still comes from the page file. Pills that
aren't showing right now (nothing playing, the alarm pill beside an alarm chip) keep their place.

**✎ next to the page title** renames the page: on a room's page the room itself (`rooms.<area>.name`,
everywhere), on any other page its title and its name in the page bar (`pages_config.<page>.title`,
e.g. `pages_config: { member-zoe: { title: Zoe's room } }`). Empty = the automatic title. Renaming a
page or a tile opens HomeView's own small sheet (Enter saves, Esc cancels), not the browser's prompt,
which some kiosk browsers block. While you edit, the edit bar is a row of its own under the title and
the pills, so the pills stay where they were.

Each change is saved straight away, and the page stays where you scrolled to. **Settings** opens the settings editor, **Done** leaves
edit mode. Turn the double tap off with `edit_button: false`.

### 2. The settings editor

Everything else, without YAML: page order, theme, favourites, people, calendars, rooms
(order, names, icons, colours, what to show first), entities to hide, status pills, energy
sensors and the tile size. Open it from edit mode → **Settings**, or from Home Assistant's own
⋮ → **Edit dashboard**. The **YAML** button shows the configuration it writes.

### 3. YAML

The raw configuration editor (⋮ → Edit dashboard → ⋮ → Raw configuration editor) takes every
option, including the ones the editor doesn't show: per-tile overrides (`customize`), your own
sections, tiles and cards, and your own pages. A typical small config:

```yaml
strategy:
  type: custom:homeview
  title: The Smiths
  room_order: [living_room, kitchen, kids_room]
  rooms:
    kitchen: { color: green, entities: [light.island, light.pendants, switch.coffee] }
  exclude_entities: [light.router_led]
  customize:
    climate.hallway: { name: Heating, size: 2x1 }
    light.lamp_3: { name: Reading lamp, icon: mdi:floor-lamp }
  home:
    favorites: [lock.front_door, cover.garage, climate.hallway, scene.movie_night]
```

**A YAML dashboard** (`mode: yaml` in `configuration.yaml`, e.g. to load page files from
`custom_pages/`) can still be edited on screen:
- Home Assistant can't save a YAML dashboard, so HomeView keeps what you change in edit mode and in
  Settings in a hidden companion dashboard, `<dashboard>-edits`. It's made on the first save, out of
  the sidebar and admin-only.
- HomeView lays those changes over the YAML each time it loads, and everyone sees them.
- Only what differs from the YAML is kept, per entity, room or setting, so the rest of your YAML
  stays in charge. Custom pages always come from the files.
- To start over, delete that dashboard (Settings → Dashboards).
- `ui_edits: false` turns this off: HomeView then shows the YAML to paste into the file instead.
- Note: the companion's name follows the dashboard's address. If you rename the dashboard, copy
  the old `<dashboard>-edits` into the new one, or the edits stay behind.

**A second dashboard that mirrors the first** (a test copy, a kiosk): make a dashboard in the UI
and set its raw config to

```yaml
strategy:
  type: custom:homeview
  from: home-view          # the other dashboard's address
```

It shows that dashboard's settings, pages and on-screen edits, read each time it loads. Changes you
make on the copy (edit mode, Settings) are kept in its own config as `edits:` and never touch the
original.

Admins see a note on the page when the config has an option HomeView doesn't know — usually
a typo.

## Your own tiles, cards and pages

Add a section to any page with `pages_config.<page>.sections`, to a room's page with
`rooms.<area>.sections`, or make whole new pages with `custom_pages`:

```yaml
strategy:
  type: custom:homeview
  pages_config:
    home:
      sections:
        - title: Good morning
          position: top              # top = above HomeView's own tiles (default: below)
          tiles:
            - scene.morning
            - { entity: cover.blinds, name: Blinds, size: 2x1 }
            - { type: agenda, size: 2x2 }
  rooms:
    garden:
      sections:
        - title: Watering
          tiles:
            - switch.sprinkler_front
            - { card: { type: history-graph, entities: [sensor.soil_moisture] }, size: 4x2 }
  custom_pages:
    - path: kids
      title: Kids
      icon: mdi:teddy-bear
      color: pink
      sections:
        - title: Bedtime
          tiles:
            - light.kids_room
            - media_player.kids_speaker
            - { type: person, entity: person.emma }
        - title: Cameras
          tiles:
            - { type: camera, entity: camera.nursery, size: 4x2 }
```

A **tile** is one of:

| Tile | Example |
|---|---|
| An entity | `light.kitchen` or `{ entity: light.kitchen, name: Island, icon: mdi:x, size: 2x1, tap: more-info }` |
| A room | `{ type: room, area: kitchen }` |
| A HomeView widget | `{ type: clock }` · `weather` · `forecast` · `date` · `next_event` · `agenda` (`calendars`, `days`) · `camera` (`entity`) · `person` (`entity`) · `chart` (`entity`) · `air` · `energy_now` / `energy_flow` (live power from your Energy settings) · `slideshow` (your own photo tile) · `weather_animation` (just the sky, no words or numbers) · `button` / `fader` ([control pages](../custom_pages/README.md#sections-and-tiles-for-control-pages)) |
| **Any Home Assistant card** | `{ card: { type: thermostat, entity: climate.hallway }, size: 2x2 }` — anything you'd put in a normal dashboard, including HACS cards |

A tile type HomeView doesn't know, or a room tile for an area that doesn't exist, is left out, and
admins get a note saying which. A tile that can't be drawn (odd data) shows a small "Tile error"
placeholder; the rest of the page carries on.

`size` is `WxH` in grid cells (`1x1`, `2x1`, `2x2`, `4x2` …) — fractions to the quarter cell
too (`2x2.5`, `1.5x1`, `[2, 1.5]`), so a tile can sit between whole rows — or `full` / `half`
the page's width with a height (`full x 3`); it shrinks on narrow screens. `phone_size: 2x5`
sets the size on phones (2 columns, rows of 64 px) for a card that would otherwise be too tall
or too short there. `tap: more-info` makes a tap open the details instead of toggling.
`bare: true` takes a tile's chrome away (date, clock, forecast and agenda get the Widgets
board's look and its orange accent; `accent:` on the tile or the page names another), `pane: true`
puts any tile on the board's clear-glass pane (the shade a bare forecast/agenda sits on, so a
card or weather tile beside one matches), and on a
weather tile `big: true` / `big: false` forces the big or the small layout instead of letting
the height decide (the big one scales into a 1.25-high tile: `{ type: weather, size: 2x1.25,
big: true }`), and `date_time: false` takes the big layout's time and date row away.

**Shaping a whole page.** A custom page (or a built-in page under `pages_config.<page>`) can
carry Home's control chips (`chips: true`, or your own list), drop its date / title block
(`header: false` / `none`, or keep half of it: `header: title` / `header: date`), and sit
over an aura background: the slideshow's photo blurred behind the
page (`background: { photo_aura: true }`, or a fixed `image:`), or the weather animation's sky
(`background: { weather_aura: true }`; with `blur: 12` — pixels, `0` sharp — it is the
animation itself behind the page, blurred that much, instead of the sampled wash). Or a
custom page can be one Lovelace card and nothing else — `card: { type: …, … }` fills the page edge to edge, no header, background or border,
with the page bar, pills, chips and swipe floating over it. Ready-made:
[`my-widgets.yaml`](../custom_pages/my-widgets.yaml) (your own Widgets page) and
[`weather-card.yaml`](../custom_pages/weather-card.yaml) (one card, the whole page).

Custom pages come after HomeView's pages unless you list their `path` in `pages:`.

**Page files you can keep and share.** The [`custom_pages/`](../custom_pages/) folder has a starter
([`sample.yaml`](../custom_pages/sample.yaml)) and ready-made pages: *Media*, *Energy History*,
*Pond*, *Admin* and *Days off*, which open by a hold or a tap (the TV tile, the Energy pill, a
Pond pill, the Home title), plus *Widgets (your own)* and *Weather (one card)* to put in
`pages:`. The house-specific ones have a `vars:` block at the top, so a shared page works after
you change only that.
They live in `/config/homeview/custom_pages/`, one file per page, loaded with
`!include_dir_list`. Edit mode → **Reload pages** picks up a new or edited file with no restart.
The guide, [`custom_pages/README.md`](../custom_pages/README.md), covers writing a page and setting
up Home Assistant for it.

**Hold to open a page.** `tap:` / `hold:` can name a page path:

```yaml
  pages_config:
    home: { hold: admin }                             # hold the Home title
  pills: [alarm, climate, { pill: energy, hold: energy-history }, lights, locks, openings, safety, batteries, media,
          { entity: sensor.water_heater_temp, name: Hot water, hold: water }]   # a pill of your own
  customize:
    media_player.living_room_tv: { hold: media }      # the TV tile, wherever it appears
```

A custom page with `subview: true` stays out of the page bar and gets a ✕ that goes back. The
same for a built-in page with `pages_config: { energy: { popup: true } }`: the Energy pill opens it.
A page file with `pill: { entity, name, icon }` adds its own pill to Home.
`admin_only: true` limits it to viewers who see every page: admins, unless `access` gives them a list, and logins with `access: all`.
Give every page file a `path:` — without one a page is called `page-<n>` by its place in the list,
so adding a page before it changes its address (admins get a note on the page). In a page's text,
`$$` is a plain `$` ("Price: $$5"); `$name` is one of its `vars:`.

### Conditions, patterns, times, confirm and defaults

Five options for your own sections and tiles (on any page, a room's page or a page file). Each is
off until you write it, and none of them costs anything where it isn't used.

```yaml
strategy:
  type: custom:homeview
  exclude_entities: ['sensor.*_linkquality', { label: not_on_dashboard }]   # patterns hide too
  customize:
    switch.siren: { confirm: { only: turn_on, text: Sound the siren for 60 s?, action: Sound } }
  pages_config:
    home:
      sections:
        - title: Rain
          show_when: binary_sensor.rain_expected           # only while it's on
          tiles: [{ type: forecast, size: 2x2 }]
  custom_pages:
    - path: vacuum
      title: Vacuum
      subview: true
      sections:
        - title: Robot
          tiles:
            - vacuum.robot
            - { entity: vacuum.robot, name: Battery, attribute: battery_level, unit: '%' }
            - { entity: vacuum.robot, name: Last run, attribute: last_changed, format: since }
        - title: Rooms to clean
          tiles:
            - { match: 'switch.robot_*_selected', tap: toggle }   # one tile per matching switch
        - title: Cleaning
          show_when: { entity: vacuum.robot, state: [cleaning, returning] }
          layout: pills
          defaults: { type: button, target: vacuum.robot }      # every tile below gets these
          tiles:
            - { name: Stop, icon: mdi:stop, action: vacuum.stop }
            - { name: Send home, icon: mdi:home-import-outline, action: vacuum.return_to_base }
        - title: Alarm clock
          layout: pills
          tiles:
            - { entity: input_datetime.wake_up, name: Wake, format: until }   # "Wake 9 h 20 min"
```

| Option | On | What it does |
|---|---|---|
| `show_when:` | a tile, a section, a pill in `pills:`, a page's `pill:` | Shows it only while a condition holds, and follows the state live: an entity (`binary_sensor.x`: while it's on), `{ entity, state: [..] }` / `state_not:`, `{ entity, above:, below: }` (numbers or entities), `attribute:` instead of the state, `{ user: [alex, mia] }`, `{ admin: true }`, combined with `or:` / `and:` / `not:` (a list = all). Home Assistant's own `condition:` visibility shapes work too. A section whose tiles are all hidden hides as well. Edit mode shows everything, the hidden ones faded |
| Patterns | `exclude_entities`, a section's `tiles` | A glob (`light.kids_room_*`, `sensor.*_battery`; `*` any text, `?` one character) or a filter `{ domain, area, label, device_class, integration, entity_id, not }` (area and label by id or name). In tiles, `{ match: <glob or filter>, …tile options }` makes one tile per entity, by name; `state:` in its filter shows each only while it's in that state |
| `format:` / `attribute:` | an entity tile or pill | Times from an `input_datetime`, a date / time entity, a timestamp sensor or an attribute: `time`, `date`, `datetime`, `relative` ("in 2 hours"), `until` ("2 h 5 min"), `since` ("3 h 20 min"). `attribute:` shows an attribute instead of the state (`last_changed`: when it last changed). `input_datetime` helpers are value pills in `layout: pills` now too |
| `confirm:` | a tile, a chip, a button, `customize.<entity>` | Asks first in HomeView's own sheet: `true`, `turn_on` / `turn_off` (only then), your question, or `{ text, only, action }`. In `customize` it asks wherever that entity can be switched (a tile's own `confirm:` wins). Locks and garage doors still ask every time; `confirm:` gives them your words |
| `defaults:` | a section | Tile options every tile of the section gets (the tile's own win): a remote's `{ type: button, action: remote.send_command, target: remote.tv }` once instead of on every key |

Admins get a note on the page for a key HomeView doesn't know in a section, a `customize` entry, a
condition, a filter or `confirm:`, a pattern that matches nothing, and a `show_when` entity Home
Assistant doesn't have. The details, with more examples: [`custom_pages/README.md`](../custom_pages/README.md#conditions-patterns-times-confirm-and-defaults).

## All options

Everything is optional. **Every option in one file, with an example value:**
[`examples/full.yaml`](../examples/full.yaml). The tables below say what each option does, its default
("—" = none; words = what HomeView picks by itself) and the version it came in ("next" = the next
release). Keys of your own pages, sections and tiles: [custom_pages/README.md → Every
key](../custom_pages/README.md#every-key).

<!-- BEGIN GENERATED options: scripts/gen-docs.mjs writes this from schema/options.json. Edit the schema, not this block. -->

### General

| Option | Type | Default | Since | What it does |
|---|---|---|---|---|
| `type` | `custom:homeview`, `custom:homeview-dev` | required | 0.1.0 | The dashboard strategy. The only line you need; every other option is optional. (`custom:homeview-dev`: a development copy made by `scripts/dev-build.sh`.) |
| `title` | string | your home's name (Settings → System → General) | 0.1.0 | The Home page's title and the dashboard's name. |
| `theme` | `auto`, `light`, `dark` | `auto` | 0.1.0 | Light or dark; `auto` follows Home Assistant on each screen. Home Assistant's cards on HomeView's pages take HomeView's look too: light, dark or the night face. |
| `style` | `glass`, `classic`, entity | `glass` | 0.10.0 | The look. `glass` (Liquid Glass): tiles and controls are translucent materials over a soft wallpaper in each page's colours; the page dots, the ✕ and the dimmed page behind a sheet use a live blur. `classic`: the solid look HomeView had before 0.10. Or an entity whose state says which (`Glass` / `Classic`, any case; anything else, unknown or unavailable: glass): the pages switch when it changes, without reloading. A screen's own *Look on this screen* (settings) wins. See [Look](#look-glass-or-classic). |
| `glass` | object | — | 0.10.0 | Fine-tuning for `style: glass`; every key optional. |
| `glass.live_blur` | `auto`, `true`, `false`, boolean | `auto` | 0.10.0 | The few live blurs: the page dots, the ✕, the full-screen button, a toast and the dimmed page behind a sheet. `auto`: on, wall tablets included; never at night, in edit mode or with reduced transparency. `false`: none (everything else stays glass). |
| `glass.photo_aura` | boolean | `true` | 0.10.0 | Widgets: the photo's colours fill the board behind the clock. Off at night. |
| `glass.wallpaper` | `aura`, `plain` | `aura` | 0.10.0 | `aura`: a soft wallpaper in the page's colours behind the glass; `plain`: the classic gradient. |
| `glass.screens` | string list | — | 0.10.0 | Only these logins get glass (a person entity or a login's name, as in `guest.screens`); the others keep classic. |
| `pages` | page list | `[widgets, home, living, rooms, energy, cameras]` | 0.1.0 | Which pages, in this order (also the swipe order). `rooms` = a page per family member's room (with no member rooms, the all-rooms directory). Also `all_rooms`, `people` and your own pages' paths. Old names still work: `family` = `living`, `members` = `rooms`. A page with nothing to show is left out. |
| `pages_config` | map | — | 0.1.0 | Per page: a page id (`home`, `living` …), a person page's path (`member-zoe`) or your own page's path. |
| `pages_config.<page>.title` | string | — | 0.1.0 | The page's title and its name in the page bar (✎ in edit mode). |
| `pages_config.<page>.icon` | icon | — | 0.1.0 | The page's icon in the page bar. |
| `pages_config.<page>.color` | color | — | 0.1.0 | The page's tint: a colour name (red, orange, amber, yellow, lime, green, teal, cyan, blue, indigo, purple, pink, brown, grey …) or a hue 0–360. |
| `pages_config.<page>.accent` | string, number, boolean | — | next | The page's accent colour instead of its tint's: `orange` (the Widgets board's orange), a colour name or hue 0–360, or a CSS colour. Without it, `bare:` tiles still get the board's orange. |
| `pages_config.<page>.background` | boolean, object | — | next | An aura background for the page: `true` or `{ photo_aura: true, … }` for the slideshow photo, `{ weather_aura: true }` for the weather sky (the keys below). |
| `pages_config.<page>.background.photo_aura` | boolean | `false` | next | The Widgets photo aura behind the whole page: the slideshow's current photo, blurred, under a veil. Glass style only; off at night, in classic, with `glass.photo_aura: false` and with reduced transparency. |
| `pages_config.<page>.background.slideshow` | string | — | next | Its own photo folder (`media-source://…` or `samples`); without it, the Widgets slideshow's folder. `false` = no background. Guests always get `guest.slideshow` or the sample photos. |
| `pages_config.<page>.background.slideshow_interval` | number | — | next | Change photo every this many seconds; without it, the Widgets interval. |
| `pages_config.<page>.background.image` | string | — | next | A fixed picture instead of a slideshow, e.g. `/local/wallpaper.jpg` (guests still get the guest slideshow). |
| `pages_config.<page>.background.veil` | number | — | next | How strong the veil over the photo is, 0 to 1; without it, the Widgets board's veil. |
| `pages_config.<page>.background.weather_aura` | boolean | `false` | next | The weather animation's sky, blurred under a veil, behind the whole page instead of a photo. Glass style only; off in classic, with `glass.photo_aura: false` and with reduced transparency, but it stays on the night face, dimmed, while a photo aura goes off there. Guests get it too (weather is not private). |
| `pages_config.<page>.background.entity` | entity | — | next | With `weather_aura:`: the weather entity; without it, the dashboard's weather entity, else the first one Home Assistant has. |
| `pages_config.<page>.background.animation` | boolean | `true` | next | With `weather_aura:`: `false` = a still sky (it still follows the condition, the sun and the moon). |
| `pages_config.<page>.background.blur` | number | — | next | With `weather_aura:`: the animation itself behind the page, blurred this many pixels, 0 to 60 (`0` = sharp, `12` is a good start); without it, the sky is sampled into the soft aura wash. It pauses off screen and is still with reduced motion or `animation: false`. |
| `pages_config.<page>.chips` | list, boolean | — | next | Control chips under the title, as on Home: a list like `home.chips` (an entity, an object with the keys below, or a page shortcut `{ icon, label, tap: <page> }` with no entity; `'\|'` starts a new group), `true` for Home's chips, `false` or nothing for none. |
| `pages_config.<page>.chips[].entity` | entity | — | next | The entity. Leave it out for a shortcut chip that only opens a page (`tap: <page>`, with `icon:` / `label:`). |
| `pages_config.<page>.chips[].name` | string | — | next | Its name (in the confirm sheet). |
| `pages_config.<page>.chips[].icon` | icon | — | next | Its icon (a shortcut chip's, or an entity chip's in both states unless `icon_on` / `icon_off` say otherwise). |
| `pages_config.<page>.chips[].icon_on` | icon | — | next | The icon while on. |
| `pages_config.<page>.chips[].icon_off` | icon | — | next | The icon while off. |
| `pages_config.<page>.chips[].color` | color | — | next | A switch's colour while on: `security` (green), `light` (orange), `climate` (blue) or a CSS colour. A shortcut chip's colour, lit. |
| `pages_config.<page>.chips[].confirm` | boolean, string, { text, only, action } | — | next | Ask first (locks, garage doors and the water valve always do): `true`, `turn_on` / `turn_off`, your question, or `{ text, only, action }` (see `customize.<entity>.confirm`). |
| `pages_config.<page>.chips[].off_warn` | boolean | — | next | Amber while off (something that should stay on). |
| `pages_config.<page>.chips[].ok` | string, string list | — | next | States that turn it green — for an entity that is never "on", such as a sensor (`ok: [Off-Peak]`). Icon only, no word. |
| `pages_config.<page>.chips[].alert` | string, string list | — | next | States that turn it filled red, as on a pill (`alert: [Peak]`). Icon only, no word. |
| `pages_config.<page>.chips[].tap` | string | — | next | What a tap does: `more-info` (the details instead of switching), `toggle`, `none`, or a page path to open (`tap: heating`; a leading `/` is another dashboard) — as on a tile or a pill. A hold still opens the details unless `hold:` says otherwise. |
| `pages_config.<page>.chips[].hold` | string | — | next | What a hold does: `more-info` (the default), `toggle` (switch it on a hold), `none`, or a page path to open (`hold: heating` — a tap still switches it). |
| `pages_config.<page>.chips[].label` | string | — | next | A short word beside the icon on tablets and in a browser ("Auto lights"), so a mode switch says what it is; phones show the icon only. The chip's own word (Open, Offline …) takes its place while there is one. |
| `pages_config.<page>.header` | boolean, `true`, `false`, `title`, `date`, `none` | `true` | next | How much of the date / title block at the top shows: `true` (or nothing) = the date line and the title row; `title` = the title row only; `date` = the date line only; `false` / `none` = neither (build your own Widgets page from `bare:` tiles). The page bar, pills, chips and people stay in every mode, and edit mode shows the full block again. |
| `pages_config.<page>.card` | object | — | next | Your own page only: one Lovelace card filling the whole page, edge to edge — no header (unless `header: true` / `title` / `date` brings that much of it back, over the card), no sections, no background or wallpaper; the page bar, pills, chips, dots and swipe float over it. The card's own settings, with its `type:`. |
| `pages_config.<page>.sections` | list of sections | — | 0.2.0 | Your own sections on this page (see [Your own tiles, cards and pages](#your-own-tiles-cards-and-pages)). |
| `pages_config.<page>.hold` | page | — | 0.8.8 | Hold the page's title to open this page (a path), e.g. `admin`. |
| `pages_config.<page>.popup` | boolean | `false` | 0.8.9 | A built-in page as a pop-up: not in the page bar or the swipe order, opened from its pill (Energy); ✕ goes back. |
| `font` | string, object | each screen's system font | 0.8.15 | The whole dashboard in a font of your own, served by your Home Assistant: `geist` or `inter` (put the font file in place, see [Fonts](#fonts)), a font the screens already have (`Georgia`), or `{ family, url, weight }`. The clock keeps the system font. |
| `font.family` | string | — | 0.8.15 | The font's name. |
| `font.url` | string, list | — | 0.8.15 | Where to load it from, e.g. `/local/fonts/myfont.woff2`; a list is tried in order (the first file that's there, e.g. a `.woff2`, then a `.ttf`). |
| `font.weight` | string, number | `100 900` | 0.8.15 | The weights the file has. |

### Rooms

| Option | Type | Default | Since | What it does |
|---|---|---|---|---|
| `room_order` | area list | by floor, then by name | 0.1.0 | These rooms (area ids) first, in this order; the rest after. |
| `living_rooms` | area list | the shared indoor rooms (not bedrooms, bathrooms, outdoor rooms or a family member's room), living spaces first | 0.5.0 | The rooms on the Living page, in this order. |
| `hide_rooms` | area list | — | 0.1.0 | Rooms (areas) to leave out everywhere. |
| `rooms` | map | — | 0.1.0 | Per room, by its area id. |
| `rooms.<area>.name` | string | the area's name | 0.1.0 | The room's name everywhere (✎ in edit mode). |
| `rooms.<area>.icon` | icon | the area's icon, else one that fits its name | 0.1.0 | The room's icon. |
| `rooms.<area>.color` | color | one of ten tints, in turn | 0.1.0 | The room's tint: a colour name or a hue 0–360 (🎨 in edit mode); a person's page takes their room's colour. |
| `rooms.<area>.temperature` | entity | the area's own setting, else its first temperature sensor | 0.1.0 | The room's temperature sensor. |
| `rooms.<area>.humidity` | entity | the area's own setting, else its first humidity sensor | 0.1.0 | The room's humidity sensor. |
| `rooms.<area>.entities` | entity list | — | 0.1.0 | Show these first, in this order: on Living, a person's page and the room's page. Edit mode's + Add, ⊖ and dragging save it here. |
| `rooms.<area>.hidden` | boolean | `false` | 0.1.0 | Leave the room out, like `hide_rooms`. |
| `rooms.<area>.sections` | list of sections | — | 0.2.0 | Your own sections on the room's page. |

### What to show

| Option | Type | Default | Since | What it does |
|---|---|---|---|---|
| `exclude_entities` | list of ids, globs or filters | — | 0.1.0 | Never show these anywhere (👁 in edit mode does the same): entity ids, globs (`sensor.*_linkquality`; `*` any text, `?` one character) or filters (`{ label: not_on_dashboard }`, `{ integration: zha, domain: sensor }`; every key: [custom_pages/README.md](../custom_pages/README.md#an-entity-filter-exclude_entities-match)). Hidden, disabled, configuration and diagnostic entities are left out anyway. The settings editor keeps the patterns as they are. |
| `customize` | map | — | 0.2.0 | Per entity, wherever its tile appears. |
| `customize.<entity>.name` | string | — | 0.2.0 | The tile's name (✎ in edit mode). |
| `customize.<entity>.icon` | icon | — | 0.2.0 | The tile's icon (◇ in edit mode). |
| `customize.<entity>.icon_on` | icon | — | 0.8.10 | The icon while it's on (open, unlocked …). |
| `customize.<entity>.icon_off` | icon | — | 0.8.10 | The icon while it's off. |
| `customize.<entity>.color_on` | color | — | 0.8.10 | The icon's colour while on: `green`, `amber`, `red`, `orange`, `blue` (the [colour code](#colours)) or a CSS colour (`#hex`, a name, `rgb()` / `hsl()`, `var(--…)`). |
| `customize.<entity>.color_off` | color | — | 0.8.10 | The icon's colour while off. |
| `customize.<entity>.size` | size | — | 0.2.0 | `WxH` in grid cells: `1x1`, `2x1`, `2x2`, `2x2.5` … — fractions to the quarter cell (⤢ in edit mode). |
| `customize.<entity>.tap` | string | — | 0.2.0 | `more-info`, `toggle`, `none`, or a page path to open. |
| `customize.<entity>.hold` | string | — | 0.8.8 | `more-info`, `toggle` (switch it on a hold), `none`, or a page path to open (the TV tile → a Media page). `tap: more-info` + `hold: toggle`: a stray tap can't switch it. |
| `customize.<entity>.hidden` | boolean | `false` | 0.2.0 | Hide it everywhere (👁 in edit mode). |
| `customize.<entity>.confirm` | boolean, string, { text, only, action } | — | 0.9.0 | Ask first wherever this entity can be switched (its tiles on every page, the pills' pop-ups, a chip, a button that toggles it): `true`, `turn_on` / `turn_off` (only before that: a lock's unlocking, a cover's opening), your question, or `{ text, only, action }`. A tile's or chip's own `confirm:` wins; locks and garage doors always ask, `confirm:` gives them your words. |
| `people` | entity list | everyone with a phone or tracker | 0.1.0 | The people HomeView shows (avatars, who's home). |
| `calendars` | entity list | every calendar | 0.1.0 | The calendars for Next, Up next and the agenda. |
| `calendar_days` | number, `false` | `30` | 0.9.1 | Tap a Next or Up next tile (Widgets' too) or an agenda: a sheet with that many days of its calendars' events, by day (Today, Tomorrow, then the date), with times, all-day events and each member's colour; the tile's own filters apply, and it never shows fewer days than the tile looks ahead. Hold the tile, or give it `tap: more-info`, for Home Assistant's calendar dialog. `false` = no sheet: a tap opens that dialog, as before. |
| `weather` | entity | the first weather entity | 0.1.0 | The weather entity. |
| `weather_location` | `home`, `phone` | `home` | 1.0.3 | Which weather a phone's Home shows. `home`: the `weather` entity's, as on every screen. `phone`: away from home (more than 10 km, or outside a larger home zone), the forecast on a phone's Home is the weather **where its user is**: from their person's GPS tracker (the [Companion app](https://companion.home-assistant.io)) when it reported in the last 30 minutes to within 2 km, else from the browser, only if it already shares its location with Home Assistant (HomeView never asks). A location arrow and the place's name (the town from the Companion app's geocoded location sensor, else the zone, else Current location) show it isn't home's; *Today* and the weekdays are that place's. The weather comes from [Open-Meteo](https://open-meteo.com) (free, no key, [CC BY 4.0](https://open-meteo.com/en/licence), credited on the tile): **the phone sends its location, rounded to about 1 km, to Open-Meteo** — only while it's away and the tile is on screen, once per 15 minutes and 5 km — and Open-Meteo keeps server logs for up to 90 days. If it doesn't answer within 3 seconds, or anything is unknown, the tile shows the `weather` entity. Tablets, Widgets and your own forecast tiles always show the `weather` entity; a tap opens its dialog. |
| `cameras` | entity list | every camera | 0.1.0 | The cameras on the Cameras page. |

### People, and who sees what

| Option | Type | Default | Since | What it does |
|---|---|---|---|---|
| `access` | map | admins every page; everyone else the shared pages and only their own person page | 0.8.2 | Who sees which pages: a person entity or a login name → `all` (every page, every person page) or a list of pages (`rooms` = their own person page, `all_members` = every person page). Pages someone may not see aren't built for them; it hides, it doesn't secure. |
| `members` | entity list, object list, map, `false` | everyone whose first name is in a room's name (Bedroom Zoe, Alex's room), alphabetically | 0.4.0 | Person pages, in this order; `false` = none. By hand: `{ person.zoe: { area, calendars, name } }`. |
| `members.<person>.area` | area | — | 0.4.0 | The person's room. |
| `members.<person>.calendars` | entity list | calendars with the person's name in them | 0.4.0 | Their calendars, for their next event. |
| `members.<person>.name` | string | the person's first name | 0.4.0 | The name their page goes by. |
| `members[].person` | entity | — | 0.4.0 | The person (in a list of objects). |
| `members[].area` | area | — | 0.4.0 | The person's room. |
| `members[].calendars` | entity list | — | 0.4.0 | Their calendars. |
| `members[].name` | string | — | 0.4.0 | The name their page goes by. |
| `people_chips` | boolean | `true` | 0.1.0 | The people's avatars under the Home title. |
| `phone_favorites` | entity list, map | the main rooms' lights, then the locks (six at most) | 0.7.0 | The favourites strip on phones (Living, a person's page): one list, or one per login name with `default` for everyone else. |
| `avatars` | `samples`, `initials`, map | `samples` | 0.6.0 | People without a picture: `samples` (anime-style avatars from DiceBear, the same one each time; no names are sent) or `initials` (no internet request). Per person: `man`, `woman`, `boy`, `girl` or a picture's URL. A picture set on the person in Home Assistant always wins. |
| `location_stale_minutes` | number, `false` | `60` | 0.9.1 | A person's page says when their location was last reported, under Home / Away ("located 2:12 AM"), from their tracker (the person's source, else the person). Older than this many minutes it turns amber and reads "location from 2:12 AM": a phone's tracker can sit on an old fix for hours (location permission "While using"), and Home alone wouldn't show it. Person tiles elsewhere show it only once it's old. `false` = never amber (the time still shows on the person's page). |
| `guest` | entity, object | off | 0.9.0 | The guest view (see [Guest view](#guest-view)): while the entity is on, shared screens leave out the person pages, People, Cameras and admin-only pages (out of the swipe order, the page dots and the page bar), the people on Home and every camera, person and calendar tile; Widgets drops the agenda and shows the sample photos. A "Guest" label by the title says why. Every screen but admins', unless `screens` names them. It hides, it doesn't secure. |
| `guest.entity` | entity | — | 0.9.0 | The helper that turns it on (on = guests are here). Without one, the `screens` listed always show the guest view. |
| `guest.screens` | string list | every screen but admins' | 0.9.0 | Only these logins: a person entity or a login's name (admins too, when listed). |
| `guest.hide` | page list | `[]` | 0.9.0 | More pages to hide (person pages, People, Cameras and admin-only pages always are). |
| `guest.slideshow` | string, `false` | `samples` | 0.9.0 | The photos on Widgets in the guest view: a media folder, `samples`, or `false` for none. |

### Home, Widgets, pills and warnings

| Option | Type | Default | Since | What it does |
|---|---|---|---|---|
| `widgets` | object | — | 0.5.0 | The Widgets page. |
| `widgets.slideshow` | string, `false` | the first media folder named Photos, Pictures, Slideshow …, else sample photos (from picsum.photos) | 0.5.0 | The photo folder (`media-source://…`), `samples`, or `false` for none. |
| `widgets.slideshow_interval` | number | `60` | 0.5.0 | Seconds per photo. |
| `widgets.slideshow_thumbnail` | string | — | 0.5.0 | A smaller copy to try first, e.g. `{dir}/.@__thumb/s800{name}` on a QNAP NAS; falls back to the full photo. |
| `widgets.camera` | entity | — | 0.5.0 | A camera here instead of the photos (the camera is on Home). |
| `widgets.font` | string, object | — | 0.8.15 | The Widgets page alone in a font of your own (see `font`). |
| `home` | object | — | 0.1.0 | The Home page. |
| `home.favorites` | entity list | two that HomeView picks, doors first (locks, garage) | 0.1.0 | Tiles near the top of Home; `[]` = none. In edit mode ★ adds or removes one and a drag moves it. |
| `home.max_favorites` | number | `2` | 0.6.0 | How many favourites HomeView picks by itself. |
| `home.light_rooms` | area list | the two main rooms with lights | 0.4.0 | Rooms with a Lights tile on Home (tap = all on / off, hold = the room). |
| `home.max_light_rooms` | number | `2` | 0.4.0 | How many Lights tiles HomeView picks by itself. |
| `home.chips` | list, `false` | the alarm, garage doors and gates, locks and a water shut-off valve | 0.6.0 | Round control chips under the title: an entity, an object with the keys below, or a page shortcut `{ icon, label, tap: <page> }` with no entity; `'\|'` between two starts a new group (a gap before the next chip); `false` = none. Drag them in edit mode to reorder. |
| `home.chips[].entity` | entity | — | 0.6.0 | The entity. Leave it out for a shortcut chip that only opens a page (`tap: <page>`, with `icon:` / `label:`). |
| `home.chips[].name` | string | — | 0.6.0 | Its name (in the confirm sheet). |
| `home.chips[].icon` | icon | — | next | Its icon (a shortcut chip's, or an entity chip's in both states unless `icon_on` / `icon_off` say otherwise). |
| `home.chips[].icon_on` | icon | — | 0.6.0 | The icon while on. |
| `home.chips[].icon_off` | icon | — | 0.6.0 | The icon while off. |
| `home.chips[].color` | color | `security` | 0.8.8 | A switch's colour while on: `security` (green), `light` (orange), `climate` (blue) or a CSS colour. A shortcut chip's colour, lit. |
| `home.chips[].confirm` | boolean, string, { text, only, action } | — | 0.6.0 | Ask first (locks, garage doors and the water valve always do): `true`, `turn_on` / `turn_off`, your question, or `{ text, only, action }` (see `customize.<entity>.confirm`). |
| `home.chips[].off_warn` | boolean | — | 0.6.0 | Amber while off (something that should stay on). |
| `home.chips[].ok` | string, string list | — | next | States that turn it green — for an entity that is never "on", such as a sensor (`ok: [Off-Peak]`). Icon only, no word. |
| `home.chips[].alert` | string, string list | — | next | States that turn it filled red, as on a pill (`alert: [Peak]`). Icon only, no word. |
| `home.chips[].tap` | string | — | 0.6.0 | What a tap does: `more-info` (the details instead of switching), `toggle`, `none`, or a page path to open (`tap: heating`; a leading `/` is another dashboard) — as on a tile or a pill. A hold still opens the details unless `hold:` says otherwise. |
| `home.chips[].hold` | string | — | next | What a hold does: `more-info` (the default), `toggle` (switch it on a hold), `none`, or a page path to open (`hold: heating` — a tap still switches it). |
| `home.chips[].label` | string | — | 0.9.0 | A short word beside the icon on tablets and in a browser ("Auto lights"), so a mode switch says what it is; phones show the icon only. The chip's own word (Open, Offline …) takes its place while there is one. |
| `home.camera` | entity, `false` | the first camera | 0.4.0 | The camera on Home; `false` = none. |
| `home.air` | boolean | `true` | 0.4.0 | The air-quality tile, when there's an AQI, PM2.5, CO₂ or VOC sensor. |
| `home.rooms` | boolean | `false` | 0.1.0 | Room tiles on Home (they're on Living and each room's page). |
| `home.scenes` | boolean | `true` | 0.1.0 | The scenes on Home. |
| `home.max_scenes` | number | `8` | 0.1.0 | The most scenes on Home. |
| `pills` | list, `false` | `[alarm, climate, energy, lights, locks, openings, safety, batteries, media]` | 0.1.0 | The status pills on Home, in this order: `alarm`, `climate`, `energy`, `lights`, `locks`, `openings`, `safety`, `batteries`, `media`, `warnings`, or an object with the keys below; `false` = none. Drag them in edit mode to reorder. |
| `pills[].pill` | string | — | 0.8.8 | A built-in pill with a `hold:` (or `tap:`) of its own: `{ pill: energy, hold: energy-history }`. |
| `pills[].entity` | entity | — | 0.8.8 | A pill of your own: this entity's state. |
| `pills[].name` | string | — | 0.8.8 | Its name, before the state; `''` = the state alone. |
| `pills[].icon` | icon | — | 0.8.8 | Its icon. |
| `pills[].alert` | string, string list | — | 0.8.8 | States that turn it red. |
| `pills[].unit` | `W`, `kW`, `MW` | — | 0.8.13 | A power sensor's value in this unit. |
| `pills[].format` | `time`, `date`, `datetime`, `relative`, `until`, `since` | — | 0.9.0 | Show a time in this format (an `input_datetime`, a date / time entity, a timestamp sensor, or the `attribute` that holds one): "in 2 hours", "2 h 5 min" … (see the tile key `format`). |
| `pills[].attribute` | string | — | 0.9.0 | Show this attribute instead of the state (`last_changed`: when the state last changed). |
| `pills[].show_when` | entity, condition, list of conditions, boolean | — | 0.9.0 | Show the pill only while this condition holds (see the tile key `show_when`). |
| `pills[].tap` | string | — | 0.8.8 | A page path to open on a tap. |
| `pills[].hold` | string | — | 0.8.8 | A page path to open on a hold. |
| `pills[].page_pill` | page | — | 0.8.12 | Where your own page's pill (`pill:` in its file) goes in the order; its look comes from the page file. |
| `warnings` | list of rules | — | 0.8.17 | A Warnings pill, first on Home, only while one of these rules is true; tap = a pop-up with each warning's entities. In edit mode tap the pill to add or remove warnings. |
| `warnings[].text` | string | `Check this` | 0.8.17 | What it says. |
| `warnings[].level` | `critical`, `notice` | `critical` | 0.8.17 | `critical` = red, `notice` = amber. |
| `warnings[].not_on` | entity, entity list | — | 0.8.17 | Rule: true while it isn't on (off, offline or missing). |
| `warnings[].on` | entity, entity list | — | 0.8.17 | Rule: true while every one is on. |
| `warnings[].off` | entity, entity list | — | 0.8.17 | Rule: true while every one is off. |
| `warnings[].all_off` | entity, entity list | — | 0.8.17 | Rule: true while all of them are off. |
| `warnings[].none_on` | entity, entity list | — | 0.9.0 | Rule: true while none is confirmed on (off, offline and missing all count), e.g. both pumps off. |
| `warnings[].text_offline` | string | "&lt;name&gt; not reporting", or "Can't check: &lt;text&gt;" for a missing entity | 0.8.17 | What it says, in amber, while the rule can't be checked. |
| `warnings[].entities` | entity list | the rule's entities | 0.8.17 | What the Warnings pop-up lists. |
| `battery_low` | number | `20` | 0.1.0 | A battery under this % counts as low (the Batteries pill). |

### Comfort words

| Option | Type | Default | Since | What it does |
|---|---|---|---|---|
| `comfort` | `thermostat`, `fixed`, object | `thermostat` | 0.8.5 | When a room is Comfy (Too cold · Cold · Comfy · Warm · Hot on room tiles). `thermostat`: the room's thermostat (its own, else the house's), from its heat setting − margin to its cool setting + margin, so a cooler night setting reads Comfy at night. `fixed`: 66–77 °F (19–25 °C). Or `{ cold, warm }`. |
| `comfort.cold` | number, entity | — | 0.8.8 | Cold below this (a number or an entity whose state is one). |
| `comfort.warm` | number, entity | — | 0.8.8 | Warm above this. |
| `comfort_thermostat` | entity | the first thermostat with a setting | 0.8.5 | The house's thermostat, for rooms without their own. |
| `comfort_margin` | number, entity | 1 °F (0.5 °C) | 0.8.5 | How far either side of the thermostat's settings still counts as Comfy (a number or an entity). |
| `comfort_limits` | object | — | 0.8.8 | The outer grades: numbers or entities (`input_number` helpers). A room is Comfy only when its temperature and humidity both are. |
| `comfort_limits.too_cold` | number, entity | 65 °F (18 °C) | 0.8.8 | Too cold below this; never closer than 3 °F (1.5 °C) to Comfy. |
| `comfort_limits.hot` | number, entity | 83 °F (28 °C) | 0.8.8 | Hot above this; Cold and Warm come from `comfort`. |
| `comfort_limits.too_dry` | number, entity | `30` | 0.8.8 | Humidity %: Too dry below this. |
| `comfort_limits.dry` | number, entity | `40` | 0.8.8 | Dry below this. |
| `comfort_limits.humid` | number, entity | `55` | 0.8.8 | Humid above this. |
| `comfort_limits.too_humid` | number, entity | `65` | 0.8.8 | Too humid above this. |

### Energy

| Option | Type | Default | Since | What it does |
|---|---|---|---|---|
| `energy` | object | — | 0.1.0 | The Energy page and live power, when Home Assistant's Energy settings don't say. Otherwise HomeView finds the sensors itself: a net sensor on the meter's own device first, a split pair if that's all there is, never an average. |
| `energy.windows` | object list | — | 0.8.0 | Off-grid share in time windows (peak hours …), from hourly statistics: `{ name, start, end, days }`, or `hours:` with several spans, each with its own days. |
| `energy.windows[].name` | string | — | 0.8.0 | The window's name. |
| `energy.windows[].start` | time | — | 0.8.0 | From (`'16:00'`). |
| `energy.windows[].end` | time | — | 0.8.0 | Until (`'24:00'` = midnight). |
| `energy.windows[].days` | string, string list, number list | every day | 0.8.0 | `weekdays`, `weekends`, `daily`, or days (`mon`, `tue` … or 0–6). |
| `energy.windows[].hours` | object list | — | 0.8.0 | Several spans instead of `start` / `end`, each with its own `days`. |
| `energy.windows[].hours[].start` | time | — | 0.8.0 | From. |
| `energy.windows[].hours[].end` | time | — | 0.8.0 | Until. |
| `energy.windows[].hours[].days` | string, string list, number list | — | 0.8.0 | The days of this span. |
| `energy.battery_energy` | entity | an energy-storage sensor | 0.8.0 | kWh left in the battery. |
| `energy.battery_capacity` | number | — | 0.8.0 | The battery's size in kWh, when there's no energy-left sensor (× the battery level). |
| `energy.grid_status` | entity, object | a sensor named like grid status | 0.8.0 | The grid's state, for the outage list and Power Flow Card Plus (its grid turns red with "Grid down" while this reads down). With unusual states: `{ entity, up: [states] }` (anything else is down) or `{ entity, down: [states] }`. Unknown or unavailable reads "grid status unknown", never "grid on". |
| `energy.grid_status.entity` | entity | — | 0.9.0 | The grid-status entity. |
| `energy.grid_status.up` | string list | — | 0.9.0 | Its states that mean the grid is up. |
| `energy.grid_status.down` | string list | — | 0.9.0 | Its states that mean the grid is down. |
| `energy.outage` | object, `false` | — | 0.9.0 | The power-outage list (see [Power outages](#power-outages)); `false` = the devices only. |
| `energy.outage.label` | string | `'Outage: turn off'` | 0.9.0 | The Home Assistant label that holds the ticks (a name or an id). |
| `energy.outage.on_label` | string | — | 0.9.0 | A second tick: turn on in an outage. |
| `energy.outage.off_action` | action | — | 0.9.0 | **Turn off ticked** runs this instead of `homeassistant.turn_off`: a script gets `entities` (the ticked switches) and `on_entities`; or `{ action, data, target }`. |
| `energy.outage.on_action` | action | — | 0.9.0 | **Turn back on** runs this instead of `homeassistant.turn_on`. |
| `energy.outage.switches` | map | — | 0.9.0 | A device's switch by hand: `{ <energy sensor>: <switch> }`. |
| `energy.home_current` | entity | on the home power sensor's device | 0.8.0 | The current for the "A at V" line. |
| `energy.voltage` | entity | on the home power sensor's device | 0.8.0 | The voltage for the "A at V" line. |
| `energy.flow_card` | `auto`, `homeview` | `auto` | 0.8.2 | `auto` = Power Flow Card Plus when it's installed (HACS), else HomeView's own; `homeview` = always HomeView's own. |
| `energy.flow_devices` | number | `0` | 0.8.2 | Devices shown as their own circles in Power Flow Card Plus. |
| `energy.flow_card_options` | object | — | 0.8.2 | Anything else for Power Flow Card Plus, laid over HomeView's settings for it: a block key by key (`entities: { grid: { power_outage: { label_alert: Outage } } }` changes only that), `null` removes a setting. HomeView's own: whole watts and one decimal from 1 kW with the zero kept (`keep_trailing_zeros: true`: "3.0 kW", as its tiles), and the grid in red with "Grid down" while `grid_status` reads down. A `power_outage` of your own with an `entity` or `state_alert` is passed as it is. |
| `energy.solar_power` | entity | the Energy settings' power sensor, else one named like it | 0.1.0 | Solar power now. |
| `energy.grid_power` | entity | the Energy settings' power sensor, else a net sensor named like it | 0.1.0 | Grid power now: + import, − export (a net sensor). |
| `energy.grid_import_power` | entity | — | 0.8.3 | Without a net sensor: a split pair, both positive (import). |
| `energy.grid_export_power` | entity | — | 0.8.3 | The split pair's export side. |
| `energy.battery_power` | entity | the Energy settings' power sensor, else a net sensor named like it | 0.1.0 | Battery power now: + discharge, − charge (a net sensor). |
| `energy.battery_discharge_power` | entity | — | 0.8.3 | Without a net sensor: a split pair, both positive (discharge). |
| `energy.battery_charge_power` | entity | — | 0.8.3 | The split pair's charge side. |
| `energy.battery_level` | entity | the % sensor on the battery's device, or named like it | 0.1.0 | The home battery's charge %. |
| `energy.home_power` | entity | solar + grid + battery | 0.1.0 | The home's power now. |
| `energy.devices` | number | `10` | 0.1.0 | How many devices under "Devices today". |

### Screens: full screen, start page, screensaver, night

| Option | Type | Default | Since | What it does |
|---|---|---|---|---|
| `kiosk` | boolean | `true` | 0.3.0 | Full screen: hide Home Assistant's header and sidebar. The Menu chip shows them until the page reloads; `?kiosk=off` in the address too. |
| `kiosk_chip` | boolean | `true` | 0.3.0 | The Menu / Full screen chip. Turn it off on a wall tablet so nobody leaves full screen by accident. |
| `page_dots` | boolean | `true` | 0.9.0 | Page dots at the bottom in full screen: where you are, and a tap goes to another page. |
| `fullscreen_button` | boolean | `true` | 0.9.1 | A small full-screen button in the Widgets page's corner, quiet like the page dots and fading with them: the browser hides its own bars too. Only where that works and isn't already so: not in Fully Kiosk or another app's built-in browser (an Android WebView), not on an iPhone (Safari can't), not in a home-screen web app, and not while the page is full screen. |
| `start` | page, object | phones open on Home, tablets and browsers on the first page | 0.9.0 | The page a session opens on (a link to a page is kept): one page for every screen, or `{ phone, tablet }`. |
| `start.phone` | page | `home` | 0.9.0 | Phones (narrower than 600 px). |
| `start.tablet` | page | the first page | 0.9.0 | Tablets and browsers. |
| `desktop_layout` | `tablet`, `fill` | `tablet` | 0.9.0 | A desktop browser window (no touch screen, at least 1000 px wide) lays out like a landscape tablet even when it's taller than wide; `fill` = the whole window height. Touch screens aren't changed. |
| `screensaver` | `auto`, boolean, page list, object | `auto` | 0.8.5 | A big clock after 2 minutes without a touch: `auto` = touch tablets only, `true` = every screen, `false` = never, or the keys below. Or a page to open instead of the clock (`widgets`, or `page:` below), or pages to show in turn (`[widgets, cameras, energy]`, or `cycle:` below). See [Screensaver and cycling pages](#screensaver-and-cycling-pages). |
| `screensaver.page` | page | — | 0.10.0 | Open this page after the idle time instead of showing the clock (on touch tablets; see `screens`): no overlay, its tiles and pills work at once. Not while a sheet, Home Assistant's dialog or a full-screen camera or video is open, or in edit mode (the wait starts again); already there: nothing. `screensaver: widgets` is the short form. |
| `screensaver.cycle` | page list | — | 1.0.3 | After the idle time, these pages in turn, `every` seconds each, then from the first again (on touch tablets; see `screens`). Pages this screen doesn't have (another login's, or hidden while guests are here) are skipped; it can open the page bar's pages and pop-up pages. A touch, a key or the mouse stops it on the page it's on, and so does anything else changing the page; the idle wait starts again. It holds while a sheet, Home Assistant's dialog or a full-screen camera or video is open or the screen is off; at night (`night`) it opens the first page and stays there. Used instead of `page`. `screensaver: [widgets, cameras]` is the short form. |
| `screensaver.every` | number | `30` | 1.0.3 | With `cycle`: seconds on each page (at least 10). |
| `screensaver.idle` | number | `120` | 0.8.5 | Seconds without a touch (at least 10). |
| `screensaver.screens` | string list | touch tablets (the clock with `true`: every screen) | 1.0.3 | Only these logins (a person entity or a login's name, as in `guest.screens`), on any kind of screen: a TV or a computer too. |
| `screensaver.color` | string | `'#4D7DB8'` | 0.8.5 | The clock's colour: `#hex`, a name, `rgb()` / `hsl()` or `var(--…)`. |
| `screensaver.pages` | page list | every page but Cameras (Cameras too when it's one of the pages it opens) | 0.8.5 | Only on these pages: where the wait may start (a cycle goes on through its own pages). |
| `screensaver.enabled` | boolean | `true` | 0.8.5 | `false` = off. |
| `night` | entity, `auto`, object, `false` | `false` | 0.9.0 | The night face (see [Night](#night)): an entity (night while it's on), `auto` (the sun is down and it's 9 pm or later, until morning), or `{ from, to }` every day. |
| `night.from` | time | — | 0.9.0 | Night from (`'21:30'`). |
| `night.to` | time | — | 0.9.0 | Until (`'06:30'`). |

### Your own pages

| Option | Type | Default | Since | What it does |
|---|---|---|---|---|
| `custom_pages` | list of pages | — | 0.2.0 | Pages of your own, usually one file each: `custom_pages: !include_dir_list custom_pages`. Every key of a page, a section and a tile is in [custom_pages/README.md](../custom_pages/README.md#every-key). |

### Layout and editing

| Option | Type | Default | Since | What it does |
|---|---|---|---|---|
| `tile_size` | number | the tile formula: columns 110–300 px wide, 4 rows on a screen | 0.1.0 | Instead of the standard grid: as many columns as fit tiles at least this wide (px). |
| `max_columns` | number | — | 0.1.0 | Never more columns than this. |
| `rows_on_screen` | number, map | `4` | 0.8.10 | Rows a page fits on one tablet or browser screen (tiles stay between square and 1.35 : 1): one number, or `{ <page>: n }`; `0` = square tiles. Energy keeps its own rows. |
| `swipe` | boolean | `true` | 0.1.0 | Swipe between pages. HomeView turns the swipe-navigation plugin off on this dashboard, so one swipe is one page; `false` = leave swiping to it. |
| `edit_button` | boolean | `true` | 0.2.0 | Double-tap a page title for edit mode (admins only). |
| `update_notice` | boolean | `true` | 0.2.1 | An update icon for admins when HACS has a newer HomeView. |
| `ui_edits` | boolean | `true` | 0.8.11 | On a YAML dashboard, keep what you change on screen in a hidden companion dashboard, `<dashboard>-edits`; `false` = show the YAML to paste instead. |
| `from` | string | — | 0.8.14 | Mirror another HomeView dashboard (its address): its settings, pages and on-screen edits, read each time it loads. The mirror's own changes are kept in `edits:` and never touch the original. |
| `edits` | object | — | 0.8.14 | Written by HomeView on a `from:` mirror: its own changes, laid over the source's settings. Not for editing by hand. |

<!-- END GENERATED options -->

### Fonts

HomeView uses each screen's own system font: SF Pro on an iPad, iPhone or Mac, Roboto on an Android
tablet. So the same page looks a little different on each. To make every screen look the same, give
HomeView a font of its own. It's served from your Home Assistant, so nothing is fetched from the
internet and it works offline.

Two free fonts (SIL Open Font License) are built in:

| Option | Font | Put this file in place |
|---|---|---|
| `font: geist` | **Geist**: its numbers are the closest to SF Pro's (the 6, 9 and the round bowls) | `Geist[wght].ttf` from [Google Fonts' repository](https://github.com/google/fonts/tree/main/ofl/geist) → `/config/www/fonts/geist/Geist.ttf`; faster to load: a WOFF2 copy next to it, `Geist.woff2` (70 KB instead of 169 KB; see below) |
| `font: inter` | **Inter**: very close to SF Pro overall, with rounder, curlier numbers | `web/InterVariable.woff2` from the zip on [rsms.me/inter](https://rsms.me/inter/) → `/config/www/fonts/inter/InterVariable.woff2` |

Then set `font: geist` (the whole dashboard) or `widgets: { font: geist }` (the Widgets page only).

Geist comes as a TTF only. HomeView loads `Geist.woff2` when it's there and the TTF otherwise; to make
the WOFF2 copy, with Python: `pip install fonttools brotli`, then
`python -m fontTools.ttLib.woff2 compress -o Geist.woff2 Geist.ttf` (keep the TTF too).

Any other font: `font: { family: My Font, url: /local/fonts/myfont.woff2, weight: 100 900 }`, or just
`font: Georgia` for a font the screens already have. The clock always keeps the system font.

### What goes where

- **Who sees what:** each person page belongs to the login linked to that person (Settings →
  People → the person → *Allow person to login*). Admins see every page; everyone else sees the
  shared pages and only their own person page. `access` sets it per person or login — e.g. a
  wall tablet's login with `all`, or a child who is an admin limited to their own page. Pages
  someone may not see aren't built for them at all (not in their page bar or swipe order).
- **Family members** get their own page when a room (area) is named after them — "Bedroom
  Zoe", "Alex's room" — or when you list them under `members`. A calendar with their name in
  it ("Zoe School") is used for their next event.
- **Comfort words** (*Comfy*, *Cold*, *Warm*, plus *Dry* < 30 % / *Humid* > 55 %) follow your
  thermostat: a room is *Comfy* within a degree of what the thermostat is set to right now, so a
  cooler night setting reads *Comfy* at night. A room with its own thermostat uses that one. With
  the thermostat off, or none, the fixed 66–77 °F (19–25 °C) applies.
- **Avatars:** a person's own picture (Settings → People) is always used. Everyone else gets an
  anime-style sample avatar (DiceBear "Adventurer") — the same one every time, from a hash of
  the person's entity id (no names are sent). Say who's a man or a woman for short / long
  hair: `avatars: { person.alex: man, person.zoe: woman }` (also `boy`, `girl`), or give a
  picture URL. `avatars: initials` shows the first letter instead, with no internet request.
- **Photos** for the slideshow come from Home Assistant's media: put them in **Media → My
  media** (the `media` folder in your config), or add a network share as media. Album
  subfolders are included and shuffled, nothing repeats until every photo has been shown, and
  each photo cross-fades in once it has fully loaded. Portrait photos are shown whole over a
  blurred fill. Tap the slideshow for the next photo. Until you have a photo folder it shows
  a dozen **sample photos**, loaded from picsum.photos on the internet (`slideshow: false` or a
  folder of your own stops that).
- **Rooms** are your Home Assistant **areas**. An entity belongs to a room through its own
  area or its device's area. Floors (if you use them) set the room order.
- An entity is **left out** when it is hidden, disabled, or a configuration / diagnostic entity
  (battery sensors are still counted for the Batteries pill). Hide anything else in
  edit mode or with `exclude_entities`.
- A room's **temperature / humidity** is the area's own setting (Settings → Areas), else the
  first temperature / humidity sensor in it.
- **Energy** uses Settings → Dashboards → Energy: grid, solar, battery and individual devices.
  Live power comes from the power sensors you set there, or from `energy:` above; otherwise
  HomeView finds them itself — a net sensor (grid + import / − export, battery + discharge /
  − charge) on the meter's own device first, an import / export or charge / discharge pair
  if that's all there is, never an average. The battery % is the one on the battery's device
  (or named like it). If the flow looks wrong, set `grid_power`, `battery_power` … by hand.

## Power outages

The Energy page lists every device from Home Assistant's Energy settings (Settings →
Dashboards → Energy → *Individual devices*) with its switch, power, current and energy today,
most used first. Admins tick <kbd>⏻̸</kbd> the ones to turn off when the grid goes down — the
tick adds the HA label **"Outage: turn off"** to the device's switch. That label is the **one list**:
HomeView, the blueprint below and your own automations all read it (`label_entities('Outage: turn
off')` in a template), so a tick made anywhere counts everywhere. **Turn off ticked** /
**Turn back on** act on them right away.

- **Nothing switches without asking:** the two buttons and each row's On / Off open HomeView's own
  "are you sure?" sheet (what it will switch, and what a device draws now), and only admins see them.
  Everyone else sees the list, its ticks and what's on.
- **The grid, in plain words:** "grid on" only when the grid-status entity says so; "GRID DOWN" in red;
  "grid status unknown" in amber while it's unknown or unavailable, and a state HomeView doesn't know
  is shown as it is. Name the states if yours are unusual: `grid_status: { entity: sensor.grid_status,
  up: [Active] }` (anything else is down) or `down: [islanded]`.
- **The right switch on each row:** the one named like the energy sensor (`sensor.pump_energy` →
  `switch.pump`, `sensor.plug_energy_2` → `switch.plug_2`), on the device or not; otherwise the device's
  only switch. A device with several switches and none named like it gets no button (a multi-channel
  plug's first switch is often the wrong one); pair it by hand with `outage: { switches: {
  sensor.kettle_energy: switch.kitchen_plug } }`.
- **Your own script:** `outage: { off_action: script.outage_shed, on_action: script.outage_restore }`
  runs your scripts instead of a plain turn off / on — e.g. one that keeps a pump running or sets a
  water heater to vacation mode. They get `entities` (the ticked switches) and `on_entities` (with
  `on_label`, the ones to turn on) as variables; `{ action: script.x, data: { reason: dashboard } }`
  adds your own.
- **Turn on in an outage:** `outage: { on_label: 'Outage: turn on' }` adds a second tick <kbd>⏻</kbd>
  per row (a backup pump, a battery charger …); a device is on one list at most.
- **Not for you?** `energy: { outage: false }` keeps the devices list ("Devices today") without the
  outage part.

To do it **automatically**, import the blueprint and pick your grid-status entity and that label:

[![Import blueprint](https://my.home-assistant.io/badges/blueprint_import.svg)](https://my.home-assistant.io/redirect/blueprint_import/?blueprint_url=https%3A%2F%2Fgithub.com%2Fnexhenry%2Fhomeview%2Fblob%2Fmain%2Fblueprints%2Fhomeview_outage.yaml)

It turns the labelled devices off 30 s after the grid goes down and on again 2 min after it is
back (both adjustable). A home with its own outage script runs that from its own automation instead.

**Live numbers:** energy meters usually report every few minutes, so between two readings
HomeView adds an estimate from the matching power sensor (power × time since the last
reading, at most 15 minutes) — the totals move every minute and snap to the real number at the
next reading. *Right now* shows **Live** with the time of the latest reading, or a warning when
the power sensors stop updating. Solar self-sufficiency and the window percentages are worked
out hour by hour (the current hour from 5-minute statistics), so they are close estimates.

## Colours

One colour code on every page — chips, status pills, tiles and their sheets:

| Colour | Means | For example |
|---|---|---|
| 🟢 Green | Secured, safe, fine | Locked, garage closed, water on, all doors closed, no leaks, batteries OK, sending power to the grid |
| 🟠 Amber | Needs a look | A sensor or lock **offline** (never shown as fine, and badged "!"), arming, opening / closing, batteries getting low, heating |
| 🔴 Red, filled | Act now | Unlocked, open, a leak, water shut off, alarm triggered, a battery low |
| 🔴 Red icon | The alarm is armed | Armed home / away / night |
| 🟡 Warm yellow | On, in use | Lights on, power being drawn, media playing |
| 🔵 Blue | Climate | Cooling, fans |

A chip for a switch (auto-lights, a security automation) is grey while off and coloured while on.
It's green by default, or `color: light` / `climate` / a CSS colour. `off_warn: true` makes it
amber while it's off. A chip for an entity that is never "on" — a sensor — colours by state
instead: `ok: [Off-Peak]` turns it green in those states, `alert: [Peak]` filled red, as on a
pill (icon only, no word). `label: Auto lights` puts a word beside its icon on tablets, so a mode switch
says what it is; a `'|'` in `home.chips` starts a new group (security, then modes).

**Your own colours** (`color`, `color_on` / `color_off`, a chip's `color`, the screensaver's `color`): the
words above where the option takes them, or a CSS colour — `#4D7DB8`, a name like `teal`, `rgb()` / `hsl()`
(numbers only) or `var(--a-variable)`. Anything else is ignored and the usual colour shows, so a page file
from someone else can't put anything but a colour into the page.

Coloured **words** (Comfy, Cold, Warm, Offline, an open door's "Open") use darker shades of the same
colours in light mode, so they can be read on every room tint (WCAG 4.5 : 1); icons and fills keep
the bright colours, and dark mode is unchanged.

**On and off at a glance:** in light mode a tile that's on is bright (almost white, lifted by a soft
shadow) and one that's off is recessed into the room's tint, as in Apple Home; an alert (an open door, a
leak) is a red-tinted tile instead. "On" icons are a warm yellow and "needs a look" a deeper amber, so the
two can't be confused, and anything offline carries a small amber "!" badge as well as the word.

## Taps

**Control chips** (Home): icon only until something needs attention — garage open, door
unlocked, water shut off, alarm triggered turn red with a word; arming, opening and closing
pulse; `off_warn` makes a chip amber while it's off. Tap acts (with `confirm`, asks first; the
alarm opens its panel), hold opens the details; `ok:` / `alert:` name the states that colour
it green / filled red (a tariff sensor, green off-peak and red at peak). Either press can open a page instead, as on a
tile or a pill: `tap: heating` (a page path; a leading `/` is another dashboard) or
`hold: heating` (a tap still switches it) — `tap: more-info`, `toggle` and `none` say the
other things a press can do. A chip needs no entity at all to be a shortcut:
`{ icon: mdi:radiator, label: Heating, tap: heating }` (`color:` lights it).

| Tile | Tap | Hold |
|---|---|---|
| Light, switch, fan, input boolean | Toggle | Details |
| Lock, garage door, gate | Asks (HomeView's own sheet: the device, its state and room, since when), then lock / unlock, open / close | Details |
| A device that's offline | Details | Details |
| Cover, valve | Open / close | Details |
| Media player | Play / pause | Details |
| Vacuum, mower | Start / dock | Details |
| Scene, script, button | Run | Details |
| Thermostat (wide) | − / + change the target, tile opens details | Details |
| Room (tile, phone bar, a person's room summary, title) | Toggles the room's lights: its "all lights" group, else its main light (no such light: opens the room); the **›** top right opens the room's details page | Opens the room's details page |
| Lights (a room's) | All on / off | The room's details page |
| Sensor, person, camera, weather | Details | Details |
| Status pill | Its sheet / details (Energy: the Energy page) | Its `hold:` page, else the same as a tap |
| Page title | — | Its `hold:` page (`pages_config.<page>.hold`), if set |

Any tile's tap or hold can open a page instead: `hold: <page path>` on the tile, or for every tile
of an entity, `customize.<entity>.hold`. See [`custom_pages/`](../custom_pages/README.md#taps-and-holds).
`hold: toggle` switches the entity on a hold instead (with `tap: more-info`, a stray tap can't set
off a siren), and `confirm:` asks first on whichever gesture switches it.

**Keyboard and screen readers:** a tile that does something is a button named by what it shows
("Front Door, Locked · Entry"). Tab to it; Enter or Space taps, Shift+Enter holds. With *reduce
motion* set on the device, nothing wiggles, pulses or flows.

## Using a single page as a card

Every page is also a card, `custom:homeview-page`, for use in your own dashboards:

```yaml
type: custom:homeview-page
page: living           # widgets | home | living | rooms | room | energy | cameras
area: kitchen          # for page: room
options:               # the same options as the strategy
  theme: dark
```

Use it in a **panel** view so it gets the full width. Only using pages as cards? Answer **Not now** when
HomeView offers to create a dashboard (it asks admins once; the answer is kept per user).
