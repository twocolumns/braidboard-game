# Braidboard

Circuit puzzles for the browser: 70 campaign boards, a learning path of
76 practice circuits and a new puzzle every day. No installation, no accounts, works offline.

## Play

Download or clone the repository and open `index.html` in a modern browser.
Keep the folders together. For reliable saves between pages, serve the folder
locally:

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Then visit <http://127.0.0.1:8000/>.

The full manual is in [docs/manual.txt](docs/manual.txt). An illustrated,
printable guide is in `guide.html`.

## Privacy

The game makes no requests to other sites and has no analytics or remote save
server. Progress stays in your browser's local storage. Settings has backup,
restore and erase. The full policy is in `privacy.html`.

## Layout

| Path | What it holds |
|---|---|
| `index.html`, `build.html`, `guide.html` | Learn, Build and the field guide |
| `privacy.html` | the privacy policy |
| `js/` | the game |
| `js/tutorial/` | lessons, learning path, coaching, demo playback and the quick start tour |
| `styles/` | stylesheets |
| `assets/` | sounds, icons and artwork |
| `docs/` | the player manual |
| `sw.js`, `manifest.webmanifest` | offline support and app install |

## Development

Plain HTML, CSS and JavaScript. There is no build step and there are no
dependencies. Scripts share one global scope, so their order in the HTML
pages matters.

When you publish a change to any file, also change the version in `sw.js`.
Otherwise returning players keep the cached copy. When you add, move or rename
a file the game loads, update the list in `sw.js` too. One wrong path stops the
whole offline update.

## Licence

[MIT](LICENSE)
