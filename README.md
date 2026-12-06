# cheyenneosint.com

The website for [Cheyenne](https://github.com/MJCruickshank/cheyenne), an OSINT tracking board for
satellite imagery. It is one static page: what the app does, with screenshots, and the download
buttons for the desktop app.

GitHub Pages serves this repository's `main` branch at <https://cheyenneosint.com>. There is no
build step: what is in the repository is what is served.

## Look at it locally

```sh
python3 -m http.server 8000
```

Then open <http://localhost:8000/>.

## What is here

```
index.html       The page
404.html         Shown for an address that does not exist
site/site.css    Styles. Colours, type and panel corners follow the app (web/css/board.css there)
site/site.js     Download buttons, the clock in the top bar, enlarging a screenshot
site/img/        Screenshots as WebP, each in two sizes, and og.jpg for link previews
site/fonts/      IBM Plex Mono and Share Tech Mono, with their licences
CNAME            The domain, read by GitHub Pages
.nojekyll        Tells GitHub Pages to serve the files as they are
```

## Download buttons

Each button links to a fixed address in the app's latest release, such as
`releases/latest/download/Cheyenne-mac-arm64.dmg`, so a new release needs no change here.
When the page loads, the script also reads the release from GitHub to show its version and file
sizes and to offer the visitor's own system first. The page works without the script.

If an installer is renamed in the app, change its address in `index.html`. Until the app has a
published release, the page says the first release is pending.

## Screenshots

The pictures are of the Cheyenne board. To replace one, save the new picture under the same two
file names in `site/img/` (the number in each name is its width in pixels), and update the
`width`, `height` and `alt` of its `<img>` in `index.html` if they changed.

The satellite data, imagery and live feeds shown in the screenshots belong to their providers,
who are credited in the
[app's README](https://github.com/MJCruickshank/cheyenne#credits-and-licences).

## Fonts

IBM Plex Mono and Share Tech Mono are used under the SIL Open Font License. The licence texts are
in `site/fonts/`.
