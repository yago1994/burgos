# The Burgos Survey

A walking history of Burgos in 27 stops and about 7 km, led by the army survey map of 1877. Open it on a phone:
**https://yago1994.github.io/burgos/**

- The old map carries your live position. The route follows real footpaths, in order.
- Each stop has a year, a story to read or hear, details to find on the building, a note on how certain the story is, and its sources.
- Old photographs can be explored detail by detail, or held up to the real place through the camera.
- The Cathedral is a 3D brick model you can turn and move around, with its building history and a crowd at work.

Everything is outdoors and free. No build step and no server: plain ES modules, served by GitHub Pages. Location, compass and camera need HTTPS. Alerts only arrive while the page is open.

| File | What it does |
|---|---|
| `js/stops.js` | The stops, stories, certainty notes, sources and photo details. Edit the history here. |
| `js/map.js` | The 1877 map, fitted to modern coordinates with 20 known points (roughly 10 m accuracy) |
| `js/legs.js` | Walking lines between stops |
| `js/church.js`, `js/cathedral.*` | The Cathedral explorer, its crowd, and the baked model |
| `js/stage.js`, `js/window.js` | Camera view and the old photograph standing in it |
| `tools/` | How the Cathedral was baked from brickwright |

## For whoever works on this next
Read `handover/HANDOVER_EN.md` or `handover/HANDOVER_ES.md` first. They cover the owner's direction, the new starting point, audio, music and visual polish.

## Credits
- Map: *Plano de Burgos*, Depósito de la Guerra, 1877. Bibliothèque nationale de France, public domain.
- Pictures: Juan Laurent, Joaquim Morelló, Braun and Hogenberg, and others, public domain or no known restrictions, credited in the app. From Wikimedia Commons, the Rijksmuseum, the National Gallery of Art Library, Cornell University Library and AFCEC.
- Positions and paths: © OpenStreetMap contributors, ODbL.
- Cathedral: brickwright. Part shapes from the LDraw.org Parts Library, CC BY. LEGO is a trademark of the LEGO Group, which does not sponsor or endorse this.
- three.js, MIT.
