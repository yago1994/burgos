# Destierro

A walking scavenger hunt through Burgos for phones, themed on the exile of El Cid. Nine secret stops, about two hours, nothing to pay.

**Play:** https://yago1994.github.io/burgos/

**Spoilers:** if you plan to play, don't open `js/story.js` or `js/scenes.js`.

## How it works

- The compass points to the next stop, not to north, and never says what it is.
- On arrival a bell rings. You hear a story, then find a detail in the stone.
- Raise the phone and a brick-built scene plays over the camera. Set it going and take the photo.
- Each stop earns one piece of a sword, which is also the compass needle.

English and Spanish. It works offline once it has loaded.

## Running it

Plain HTML and JavaScript with no build step. Serve the folder over HTTPS, because phones only allow location, compass and camera on secure pages. `localhost` also works for desk testing.

| File | What it does |
| --- | --- |
| `js/app.js` | Screens, game state, photos |
| `js/nav.js` | GPS, compass, step-counting fallback |
| `js/stage.js` | Camera overlay and photo capture |
| `js/bricks.js` | Brick engine and figures |
| `js/scenes.js` | The animated scenes (spoilers) |
| `js/story.js` | Text and coordinates (spoilers) |
| `js/sound.js` | Synthesised sound |

Photos and progress stay on the player's phone. `vendor/` holds three.js (MIT).

## Credits

The Cathedral is the brickwright model `creations/burgos` (11,310 pieces), baked by `tools/bake.py`. Its shaped parts come from the [LDraw.org Parts Library](https://library.ldraw.org/) (CC BY 2.0 / CC BY 4.0) and were simplified. LEGO is a trademark of the LEGO Group, which does not sponsor or endorse this project.
