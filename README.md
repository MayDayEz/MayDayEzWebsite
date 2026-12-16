# MayDayEzWebsite

Static personal website using HTML, CSS and native JavaScript ES modules on GitHub Pages. No npm install or build step.

## Open locally

Open the repository folder in VS Code and use Live Server, or run `python -m http.server 8000` and open http://localhost:8000/. Do not open index.html via file://; ES modules and favorites.json require HTTP.

## Structure

- `index.html`: markup and stylesheet/module entry points.
- `css/`: base, profile, music, effects and favorites styles (load order matters).
- `js/main.js`: initialization order.
- `js/config.js`: main BGM, Discord ID, public Supabase endpoint/key, idle timeout.
- `js/theme.js`, `js/landscape.js`, `js/ambient.js`, `js/performance.js`: sky palette, scene, particles and render budget.
- `js/music.js`, `js/visualizer.js`, `js/favorites.js`: BGM/crossfade, spectrum and Favorite Songs carousel.
- `js/discord.js`, `js/visitors.js`, `js/interactions.js`: presence, counter and interactions.
- `music/favorites.json` and MP3 files: song metadata and clips.

Edit main BGM in js/config.js and favorites in music/favorites.json. Keep filenames consistent. BGM loops independently; favorites use Play/Stop.

## External services

Lanyard supplies Discord presence. Supabase uses its existing public endpoint and publishable key. Database policies are not included. Local HTTP testing can register a visitor in the live counter. Never add private credentials or service-role keys to this public repository.

Original pre-refactor commit: 7f83c219f2ae48618297334aefe8fb8f51629979

## Scene brightness

Auto adjusts background shading and effect intensity from the local hour and the sky palette's relative luminance. Light preserves the original scene; Dark reduces brightness regardless of time. The sky, clock and time-of-day effects still follow local time. The selected mode is stored only in localStorage; no sensor, location permission, new external service or database field is required.

## Thoughts

The thought card rotates through the selected text in index.html every eight seconds, in a vertical card carousel, with cropped neighboring cards, mouse-wheel navigation, previous/next and pause controls. Rotation pauses during hover, keyboard focus, hidden tabs, idle mode, entry overlay or an open Favorite Songs dialog. Reduced-motion users start with rotation paused. No data is collected by this feature.
