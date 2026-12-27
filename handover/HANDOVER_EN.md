# The Burgos Survey: handover for audio, music and visual polish

Written 27 December 2026, for the AI taking over the styling. Version described: commit `8bb5647` on `main`.

- **Live:** https://yago1994.github.io/burgos/
- **Code:** https://github.com/yago1994/burgos (GitHub Pages serves `main`, so every push goes live)
- **Owner:** Yago. He decides on tone, voices, music and anything that changes a story.

## 1. What this is

A phone web app for walking through the history of Burgos with a group of friends. The walkers are historians from 2226 who travel to the past to look, never to change anything. An 1877 army map leads them through 27 stops, about 7 km. Each stop has a year, a short story to read or hear, details to find on the real building, a note on how certain the story is, and sources. Many have old pictures that can be held up to the real place through the camera.

It should feel like a museum audio guide where you do the walking.

## 2. Your job

**Do section 4 first:** the walk must start near Jesuitas. Then:

1. **Narration:** replace the phone's robotic voice with recorded narration.
2. **Music and ambience:** a quiet sound world that changes with the century.
3. **Interface sounds:** very few, and soft.
4. **Visual touch-ups:** the list in section 8.

Not your job unless Yago asks: new stops, new facts, route changes beyond section 4, or rebuilding the app.

## 3. What Yago has asked for

These came from him, mostly as corrections. Please do not undo them.

- Facts first, and more storytelling. **No humour for now.** He may want some later.
- Jodi Taylor's novels are a reference for historians visiting the past, not for the jokes. Never use her characters, institute, terms or text.
- **Bricks only for the Cathedral**, because it shows building. He found the brick look overdone elsewhere.
- The old map leads the way, and the stops go in order.
- Fewer animations. More real architecture, history and old images.
- In the Cathedral: a 3D model you can move around, with a large crowd of builders.
- The walk starts near Jesuitas (section 4).
- Small secrets on the street matter more than famous monuments.
- No time limit on the walk.
- Free outdoor places only.

He rejected a time-travelling cupboard, a "Small Facts Bureau" with jokes, and brick scenes at every stop.

## 4. First task: start the walk near Jesuitas

**Yago's instruction: the journey must start near Jesuitas.** This is the school Colegio La Merced y San Francisco Javier, east of the centre and south of the river. Today the walk starts at the Arco de Santa María, about 1.3 km away on foot.

**Starting point:** `42.33988, -3.69014`, on the public path beside the school. It is a starting point, not a 28th stop. The school dates from the 20th century, so do not invent an old story for the building.

**What the 1877 map shows there:** open fields, and the Paseo de la Quinta with its rows of trees by the river. That is a natural way into the past: the walkers arrive outside the old city and walk in. A few lines of narration for this first stretch would suit it, with Yago's approval.

**Suggested order.** The way in passes the Casa de Miranda first, so swap the first two stops:

Jesuitas → `miranda` (1,030 m) → `santamaria` (700 m) → `cid` (360 m) → the rest unchanged.

This avoids walking past Miranda and coming back, and saves about 300 m. The whole walk becomes about 8 km. If Yago prefers the old order, Jesuitas to `santamaria` is about 1,320 m.

**Two files come with this document:**

- `map_wide.jpg` (4280 × 1920): the same map, extended to the east. The current `old/map.jpg` ends just before the starting point. The left edge, top edge and scale are identical, so `OX`, `OY` and `UP` in `js/map.js` stay as they are.
- `start_route.json`: the walking lines for the three new stretches.

**What to change:**

1. Replace `old/map.jpg` with `map_wide.jpg`, under the same name.
2. In `js/map.js`, change the map width `3480` to `4280` in `near()` and in the pan limit. Check the opening view and the `#open .plate` crop.
3. In `js/stops.js`, put `miranda` before `santamaria`. In `js/legs.js`, replace the first two lines with `miranda_to_santamaria` and `santamaria_to_cid`.
4. Give the first stop a `leg`, using `start_to_miranda`. The app assumes it has none: in `js/map.js`, the `LEG.forEach` line reads `XY[i - 1]`, which does not exist for the first stop, so it needs the starting point there. `leg()` and `card()` also need checking. The text "The walk starts here" should now name Jesuitas.
5. Draw a start marker that looks different from the numbered pins.
6. Correct the lines that depend on the order: `miranda` mentions "the gate you just left", and `cid` mentions "the bridge you have crossed".
7. Change "about 7 km" to "about 8 km" in `index.html` and `README.md`. Saved progress uses stop positions, so change the storage key `burgos-survey` in `js/app.js`.

The map fit was checked with points in the old town only. Compare the position dot with the real place around Jesuitas before trusting it there.

## 5. How the code is laid out

Plain ES modules. No build step, no framework, no server, no package file. Three.js r170 is in `vendor/`.

| File | What it holds |
|---|---|
| `index.html` | All screens and all CSS |
| `js/app.js` | Screens, reading aloud, arrival, photo viewer, camera, Cathedral controls |
| `js/stops.js` | Stories, years, details, certainty notes, sources, picture markers, preamble |
| `js/map.js` | The 1877 map on a canvas, fitted to real coordinates |
| `js/church.js` | Cathedral explorer, crowd, cranes, timeline, section texts (`PARTS`) |
| `js/stage.js`, `js/window.js` | Camera view and the old picture standing in it |
| `js/nav.js` | GPS, compass, step counting |
| `js/legs.js`, `js/cathedral.js`, `js/cathedral.json` | Route lines and the baked Cathedral model |
| `sw.js` | Offline cache |

Screens are the sections `#open`, `#map`, `#stop`, `#pic`, `#ar` and `#church`. `go(name)` switches between them. In the browser console, `survey` gives you `open(i)`, `go(name)`, `map`, `nav`, `STOPS` and `church`. Stop indexes start at 0.

To run it: `python3 -m http.server` in the repo folder, then open `localhost`. GPS and camera only work on `localhost` or HTTPS. Chrome DevTools can fake a position under Sensors.

## 6. Audio

### How reading aloud works today

- `text(el, paragraphs, button)` splits each paragraph into sentences and wraps each one in `<span class="s">`.
- `listen(button)` starts and pauses. `say()` speaks one sentence with `speechSynthesis`, highlights its span and scrolls to it. `hush()` stops everything. `go()` calls `hush()` when the walker leaves a stop.
- Weak points: the voice depends on the phone, it is often flat, and it may stop when the screen locks.

### What to build

- One recording per stop and language, for example `audio/en/santamaria.m4a`, plus one for the preamble.
- A small timing file beside each one with the start time of every sentence, in the same order as the spans. Keep the highlighting. It helps people follow in a noisy street.
- Keep `speechSynthesis` as the fallback if a file is missing or offline.
- Any change to a story means a new recording and new timings. **Ask Yago to approve the text before you record.**
- Make the language a parameter from the start. The app text is only in English today, and Spanish is still to come.
- Total text: 3,823 words in the stops and 163 in the preamble. At a calm pace that is roughly 28 minutes per language.

### Voice direction

- One narrator, or two at most. A calm adult voice, close to the microphone, like a good museum guide.
- Unhurried, with real pauses after dates and names.
- No theatrical voices and no imitation of historical people.
- Spanish names said properly in the English version too: Jimena, Fernán González, Coronería, Llana.
- If the voice is synthetic, say so on the About screen. Do not clone a real person's voice.

### Rules for sound

- **Nothing plays by itself.** Phones block it, and people are crossing streets. Start from a tap.
- One clear switch for music and ambience, remembered between visits. Narration has its own button.
- Lower the music under the voice by at least 12 dB. On a phone speaker outdoors, words must win.
- Fade in and out over 1 to 2 seconds. Stop everything on `go()`, on calls and when the page is hidden, except narration the walker has started.
- Mix for a phone speaker first, then headphones. Bass will not be heard.
- iPhones treat Web Audio and `<audio>` differently when the silent switch is on. Test both on a real one.
- Size: the app is now about 6.7 MB. Mono AAC at about 64 kbps gives roughly 13 to 14 MB of narration per language, so download each stop when needed and do not add it to the install list in `sw.js`.

### Where to connect sounds

| Moment | Place in `js/app.js` |
|---|---|
| Arrival at a stop | `card()`, inside `if (told !== st.at)`. It already vibrates. |
| Entering a year | `open(i)` |
| Leaving for the next stop | `done(i)` and `$('next').onclick` |
| Sliding between today and the past | `$('wipe').oninput`. A crossfade from street to old ambience would suit it well. |
| Cathedral being built | `church.onYear`, `church.onDone`, `$('cplay').onclick` |

## 7. Music

Burgos has its own music for almost every century, so use it before anything generic.

| Period | Source | Note |
|---|---|---|
| Around 1300 | **Codex Las Huelgas** | Music manuscript from the convent of Las Huelgas, in Burgos itself, which still keeps it |
| 1500s | **Antonio de Cabezón** (1510 to 1566) | Organist to the court of Charles V and Philip II, born near Burgos |
| Traditional | **Federico Olmeda**, *Folklore de Castilla o Cancionero popular de Burgos* (1903) | Folk songs of the province, collected by the Cathedral's organist |
| 1930s | **Antonio José** (1902 to 1936) | Burgos composer and the subject of stop 21 |

Local instruments: dulzaina (a folk oboe) and tamboril (a small drum), organ, voices, vihuela, bells, frame drum.

**Rights.** An old piece can be free to use while a modern edition or recording of it is not. Make new recordings or arrangements from sources that are clearly out of copyright, or use recordings with a licence that allows this. Check Antonio José's editions with special care. Write every source and licence in the README and on the About screen.

### A sound idea for each stop

The numbers are the current ones. Stops 1 and 2 change places if you follow section 4.

These are suggestions. Ambience can be recorded or designed, but it must not suggest facts we do not have.

| # | id | Year | Title | Words | Idea |
|---|---|---|---|---|---|
| 1 | santamaria | 1536 | A gate for an emperor | 154 | River, footsteps on a bridge, distant organ |
| 2 | miranda | 1545 | A canon with good taste | 124 | Quiet courtyard, vihuela |
| 3 | cid | 1081 | Exile | 171 | Horses at walking pace, wind, one low voice |
| 4 | cordon | 1497 | The house of the rope | 147 | Large room, quill on paper, soft consort |
| 5 | sanjuan | 1091 | Where the pilgrims came in | 140 | Stream, a bell, chant far away |
| 6 | haro | 1519 | The man who paid for the world | 130 | Coins, then rigging and water |
| 7 | capitania | 1936 | The balcony | 134 | **No music.** Room tone only |
| 8 | sangil | 1300 | The church above the gate | 144 | Las Huelgas voices, stone echo |
| 9 | flora | 1050 | The king's garden | 111 | Water, birds, leaves |
| 10 | tenebregosa | 1200 | The dark street | 132 | Workshops, many languages murmured |
| 11 | esteban | 1372 | Horseshoes | 136 | Frame drum, plucked strings, a wooden gate |
| 12 | retablo | 1290 | The first neighbourhood | 116 | Hillside, a small bell |
| 13 | mirador | 1813 | The hill where it began and ended | 160 | Wind. One distant low boom at most |
| 14 | sanmartin | 1390 | The rabbi who became a bishop | 164 | Restraint. One solo string line |
| 15 | solar | 1784 | An address with no house | 120 | Almost silence |
| 16 | empecinado | 1825 | The stubborn one | 130 | Dulzaina, slow |
| 17 | fgonzalez | 1586 | The arch to nowhere | 133 | Cabezón, organ, sparse |
| 18 | celestina | 1499 | A printer on the slope | 153 | Press, paper, soft lute |
| 19 | coroneria | 1250 | The door that is too high | 146 | Many feet on stairs, voices |
| 20 | llana | 1482 | Coming down to the flat | 134 | Market, chisels |
| 21 | paloma | 1936 | A composer on the Calle de la Paloma | 135 | Silence under the story. His own music at the end, only if rights allow |
| 22 | sarmental | 1808 | Two weeks before Madrid | 123 | Crowd that stops. **No gunshots** |
| 23 | catedral | 1221 | Three hundred and forty-six years | 159 | Chisels, pulleys, carts, then voices |
| 24 | gadea | 1072 | The oath | 137 | One held note |
| 25 | isla | 1939 | The last bulletin | 150 | **No music.** Do not use the original broadcast |
| 26 | consulado | 1494 | A harbour with no sea | 171 | Sheep, carts, then the sea |
| 27 | mayor | 1874 | The day the river came in | 169 | Market, rain, rising water, then today |

**Stops 7, 14, 21 and 25 need special care.** They deal with the Civil War, the persecution of the Jews and people who were killed, and some families still remember. No drama, no marches, no anthems, no slogans.

## 8. Visual polish

### The look to keep

It grows out of the 1877 map: engraved, clear, calm.

| Token | Value | Use |
|---|---|---|
| `--paper` | `#d6cab6` | Map sheet |
| `--sheet` | `#fffdf6` | Reading panels |
| `--ink` | `#242326` | Text and outlines |
| `--soft` | `#5d574e` | Secondary text |
| `--red` | `#a3182b` | Route, years, main action |
| `--blue` | `#1d5c8a` | The walker's position and links only |

Type: Abril Fatface for years and titles, Source Serif 4 for stories, Source Sans 3 for controls. Text is 18 px because it is read outdoors.

### Known loose ends, most useful first

1. **Night reading.** The app is bright, and people will walk after dark. Add a dim mode for the panels and the map.
2. **Archive marks.** `river.jpg`, `gate1900.jpg` and `apse1900.jpg` show a sliced piece of the AFCEC archive logo in the lower left corner. Crop it fully or show it whole, and keep the written credit either way.
3. **Pins 18 and 23** sit almost on top of each other when the whole route is shown.
4. **Screen changes** are abrupt. A short, quiet transition into each year would help. Respect `prefers-reduced-motion`.
5. **Cathedral panel** covers a large part of a small phone. Let it collapse.
6. **17 stops have no old picture** and show their spot on the 1877 map. The frame could be more beautiful.
7. **Opening screen** shows a crop of the map. The 1572 engraving (`old/city1572.jpg`) could make a stronger first image.
8. **Icon and sharing image.** The icon is simple, and there is no preview picture for shared links.

### Limits

- Test at 360 × 640 and 390 × 844. Nothing may scroll sideways.
- Buttons at least 44 px high. Strong contrast, for sunlight.
- Keep drawing light. The Cathedral already draws about 790,000 triangles, so add no heavy effects there.

## 9. Do not change without asking Yago

- Facts, dates, names, certainty notes and sources in `js/stops.js`.
- Stop coordinates, `js/legs.js` beyond section 4, and the 20 control points at the top of `js/map.js`.
- Picture credits and the credits on the About screen.
- The order of the stops, apart from the change in section 4.

If you find a mistake in the history, report it with a source. Do not fix it silently.

**Facts still to be checked.** These were written from general knowledge, so confirm them before recording:

- The rabbi Solomon ha-Levi becoming Bishop Pablo de Santa María (stop 14)
- The arrest and death of El Empecinado (stop 16)
- Cristóbal de Haro's earlier business in Lisbon (stop 6)
- *La Celestina*: that a single copy of the first known edition survives (stop 18)
- The loss of the Cathedral's stained glass in the 1813 explosion (stop 13)

Antonio José's life (stop 21) has since been confirmed. Sources give his death as 8, 9 or 11 October 1936, and the app already says the day is uncertain.

## 10. Before you publish

- [ ] Bump the cache name `V` in `sw.js` (now `burgos-survey-2`). Add new small files to its list, but not the narration.
- [ ] All 27 stops open, play, pause and continue. Highlighting matches the voice.
- [ ] Audio stops when leaving a stop, opening the camera or opening the Cathedral.
- [ ] The app still works with sound off and with no signal.
- [ ] Tried on a real iPhone and a real Android phone, outdoors. **Nobody has done this yet.** Everything so far was tested in a simulated phone browser with fake GPS and camera.
- [ ] New credits and licences are in the README and on the About screen.
- [ ] Yago has heard one finished stop and approved it before you make the other 26.
- [ ] The route starts near Jesuitas, and the map, the line and the texts agree.

**Good first step:** once the new start works, finish `santamaria` completely, with voice, ambience, music and the transition into 1536, and show him that.
