# Lunden's Lens Lab

The website for Lunden's free web apps for Meta Ray-Ban Display glasses, served at https://lundnm.github.io/.

Plain HTML, CSS and JS with no analytics, cookies or trackers. The pages are hand-edited static HTML; the apps themselves live in their own repos and deploy to `https://lundnm.github.io/<app>/`.

## The evening

The home page is one evening, seen through a pair of glasses. `world.js` draws the city with a WebGL fragment shader: `HOURS` lists eight moments (golden hour, dusk, dinner, rain, neon, deep night, snow, sunrise), and anything with `data-hour` moves the page to that moment as it scrolls by. Outside the lens the city is out of focus. The canvas inside `.pv-world` draws the same view, sharp. It draws at about 30 fps, stops when the tab is hidden, and holds a still frame under `prefers-reduced-motion`. Without WebGL the page keeps its gradient sky.

## Live previews

`app.js` runs each app for real inside a 600×600 display in the lens, composited additively (`mix-blend-mode: plus-lighter`) over the city. The iframe loads `/<app>/` from this same origin, so the script can drive it: arrow keys and the on-screen pad move focus with an approximation of Chromium spatial navigation, Select presses the focused control (text fields open a stand-in composer), and Back walks the app's history, then shows the app boundary. On the home page the lens stays pinned while the story scrolls, and each chapter starts its app. Live Translate waits for a click because its first run downloads about 140 MB.

An app the page started plays a short scripted demo (`DEMOS`) with sound blocked, until the visitor touches the lens or its pad. If nobody touches it, whatever the demo saved is put back to how it was.

Previews only work on the real origin (or a local server that proxies `/<app>/` to it), because a cross-origin iframe can't be driven.

## Pages

- `index.html`: the evening (launcher, then one chapter per app), install summary, about, FAQ
- `apps/<slug>.html`: one page per app (quick-notes, calculator, drink-counter, pixel-gallery, laser-shooter, live-translate)
- `how-to-add-web-apps-meta-ray-ban-display.html`: install guide, with Meta sources and the date it was last checked
- `llms.txt`, `sitemap.xml`, `robots.txt`

Bump the `?v=` on `style.css`, `world.js` and `app.js` in every page when you change them.
