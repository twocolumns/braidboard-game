const prefix = 'braidboard:' + self.registration.scope + ':'
// Caches from before the game was renamed.
const formerPrefix = 'wired:' + self.registration.scope + ':'
// Files are served cache-first. Change this on EVERY published edit, or returning
// players keep the old files and never receive the fix.
const current = prefix + '1.7.2'
const files =
  'index.html build.html guide.html privacy.html styles/style.css styles/release.css styles/inspect.css js/inspect.js js/lab.js js/boards.js js/display.js js/tutorial/tutor.js js/shared.js js/workbench.js js/guide.js js/engine.js js/saves.js js/par.js js/daily.js js/tutorial/annotations.js js/tutorial/playback.js styles/tutorial.css js/tutorial/course.js js/cheer.js js/release.js js/game.js js/composer.js js/build.js assets/audio/click.wav assets/audio/error.wav assets/audio/win.wav manifest.webmanifest assets/images/icon.svg assets/images/icon192.png assets/images/icon512.png assets/images/loom.svg assets/images/ends.svg js/tutorial/coach.js js/tutorial/path.js js/tutorial/tour-steps.js js/tutorial/tour.js'.split(
    ' ',
  )
self.addEventListener('install', (event) =>
  event.waitUntil(
    caches
      .open(current)
      .then((cache) =>
        cache.addAll(
          files.map(
            (f) => new Request(new URL(f, self.registration.scope), { cache: 'reload' }),
          ),
        ),
      ),
  ),
)
self.addEventListener('activate', (event) =>
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (k) => (k.startsWith(prefix) && k !== current) || k.startsWith(formerPrefix),
            )
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  ),
)
self.addEventListener('fetch', (event) => {
  const u = new URL(event.request.url)
  if (event.request.method !== 'GET' || !u.href.startsWith(self.registration.scope)) return
  u.search = ''
  u.hash = ''
  const file = u.href.slice(self.registration.scope.length) || 'index.html'
  if (files.includes(file))
    event.respondWith(
      caches
        .open(current)
        .then((cache) => cache.match(file))
        .then((hit) => hit || fetch(event.request)),
    )
})
