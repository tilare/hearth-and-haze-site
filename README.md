# The Hearth & Haze website

Plain HTML, CSS and JavaScript. Nothing to install, nothing to build, nothing loaded from other sites.

## Look at it on your own computer
Opening `index.html` by double-click is not enough, because browsers block parts of it. In this folder run

    python -m http.server 8000

and open http://localhost:8000.

## Change something
| What | Where |
|---|---|
| Texts of the page | `index.html` |
| Colors and sizes | the top of `css/site.css` |
| **Where Download leads** | `const DOWNLOAD` at the top of `js/main.js`: always the newest installer. Empty, the buttons say "Coming soon" |
| Discord invitation | search for `discord.gg` in all `.html` files |
| Patch notes | `python tools/notes.py "path of the game"` writes `notes.html` anew from the game's history. Read the result before publishing. The script is only on the computer of whoever makes the site |
| A clip | replace the `.mp4` in `media/clips` and the `.webp` of the same name, which is shown first |

## What is where
- `js/title.js` the title made of smoke, `js/flight.js` the way into the tower, `js/air.js` haze, embers and stars, `js/cat.js` the cat, `js/main.js` everything else
- `media/flight` the film of the flight: `large` for wide windows, `tall` for phones. The first scroll starts it, it plays at its own pace, and scrolling on only hurries it
- `fonts` with their licenses (SIL Open Font License)

Whoever asks their system for less motion gets a page that stands still, and without JavaScript everything can still be read.
