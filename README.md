# The Burgos Survey

A walking history of Burgos in 27 stops and about 8 km, led by the army survey map of 1877. Open it on a phone:
**https://yago1994.github.io/burgos/**

- Start at the flag on the public path beside Jesuitas. Walk to Casa de Miranda, then Arco de Santa María, then the Cid. The first leg is included in the distance. The eastern map fit near Jesuitas still needs a field check.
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
| `tools/` | Cathedral build tools and the scripts that make the narration, music and soundscapes |

## Credits
- Map: *Plano de Burgos*, Depósito de la Guerra, 1877. Bibliothèque nationale de France, public domain.
- Pictures: Juan Laurent, Joaquim Morelló, Braun and Hogenberg, and others, public domain or no known restrictions, credited in the app. From Wikimedia Commons, the Rijksmuseum, the National Gallery of Art Library, Cornell University Library and AFCEC.
- Positions and paths: © OpenStreetMap contributors, ODbL.
- Cathedral: brickwright. Part shapes from the LDraw.org Parts Library, CC BY. LEGO is a trademark of the LEGO Group, which does not sponsor or endorse this.
- three.js, MIT.

## Narration, music and ambience

Nothing plays until someone presses **Listen**. The introduction and all 27 stops are recorded in Spanish and English. Music and ambience have a separate remembered switch, and their own levels under **Adjust sound**.

- Narration uses [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0) with [ONNX v1.0](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0). The voices are Dora (`ef_dora`, Spanish) and George (`bm_george`, British English). They are synthetic, and the opening page says so.
- The text on screen is the only script. `tools/texts.mjs` reads it from `js/es.js`, `js/stops.js` and `js/santamaria.js`. `tools/narrate.py` spells out dates, kings and centuries, gives Spanish names Spanish sounds in the English reading, and writes `audio/{es,en}/<stop>.m4a` with the start of each sentence in the JSON beside it.
- Music and soundscapes were synthesized for this walk by `tools/score.py` and `tools/soundscapes.py`. They are an interpretation, with no borrowed recordings, scores or samples. `js/beds.js` says which stop uses which. Stops 7 and 25 have no music, and La Paloma and La Isla have no background at all.
- Audio is not stored on install. The service worker keeps each track the first time it plays. If a recording is missing, the phone reads the text aloud.

### Record again after a text change

Python with NumPy and `kokoro-onnx==0.6.1`, FFmpeg, and Node.

```sh
python tools/narrate.py /path/to/kokoro-v1.0.onnx /path/to/voices-v1.0.bin --force es cordon
```

Leave out the language and stop to fill in whatever is missing. Then raise `V` in `sw.js`.
