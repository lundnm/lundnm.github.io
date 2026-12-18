# Lunden's Lens Lab

The website for Lunden's free web apps for Meta Ray-Ban Display glasses, served at https://lundnm.github.io/.

Plain HTML, CSS and JS with no analytics, cookies or trackers. The pages are hand-edited static HTML; the apps themselves live in their own repos and deploy to `https://lundnm.github.io/<app>/`.

## Live previews

`app.js` runs each app for real inside a 600×600 lens, composited additively (`mix-blend-mode: plus-lighter`) over a CSS world backdrop, like the Glasses Studio twin. The iframe loads `/<app>/` from this same origin, so the script can drive it: arrow keys and the on-screen pad move focus with an approximation of Chromium spatial navigation, Select presses the focused control (text fields open a stand-in composer), and Back walks the app's history, then shows the app boundary. The index lens is a launcher that starts apps on demand; each app page starts its app when it scrolls into view. Live Translate waits for a click because its first run downloads about 140 MB.

Previews only work on the real origin (or a local server that proxies `/<app>/` to it), because a cross-origin iframe can't be driven.

## Pages

- `index.html`: launcher lens, app cards, install summary, FAQ
- `apps/<slug>.html`: one page per app (quick-notes, calculator, drink-counter, pixel-gallery, laser-shooter, live-translate)
- `how-to-add-web-apps-meta-ray-ban-display.html`: install guide, with Meta sources and the date it was last checked
- `llms.txt`, `sitemap.xml`, `robots.txt`
