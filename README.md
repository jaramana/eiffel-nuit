# Eiffel Nuit

A small style booklet from one rainy evening at the Eiffel Tower, 10 December 2026.

## Background

The page follows the visit up and down the tower, then collects its letters,
sounds and colours. There are wallpapers, a sound set, a ringtone and a
Windows theme to download.

This is a personal project, made for fun. It is not commercial, and it is not
affiliated with the Eiffel Tower, Microsoft or Compaq.

## Tools used

Vanilla HTML, CSS, and JavaScript. Python and ffmpeg to prepare the pictures,
clips and sounds. Claude for development.

## Repository layout

- `index.html` — the full single-page site
- `booklet.css`, `desktop.css` — styles
- `story.js` — the tower drawing, the lift, the clock and the tower's sound
- `desktop.js` — the last scene
- `booklet.js`, `making.js` — colours, sounds, downloads and the making-of
- `sparkle.js` — the lights, also offered as a download
- `fonts/` — Josefin Sans, Old Standard and Open Sans, with their licences
- `img/`, `snd/` — pictures, clips and sounds
- `downloads/`, `wallpapers/` — files for visitors

## Usage

Clips need a local server to play in every browser:

```bash
python3 -m http.server 8000
```

## Hosting

Served via GitHub Pages from the repository root, at
https://jaramana.github.io/eiffel-nuit/.

## Credits

The photographs, clips and recordings are my own. The screenshots under
"References" in the making-of belong to their owners. The fonts use the SIL
Open Font License.
