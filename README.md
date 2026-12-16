# MayDayEz Bio

Static personal bio website using HTML, CSS and native JavaScript ES modules on GitHub Pages. No npm install or build step.

## Open locally

Open the repository folder in VS Code and use Live Server, or run `python -m http.server 8000` and open http://localhost:8000/. ES modules require HTTP.

## Structure

- `index.html`: markup and stylesheet/module entry points.
- `css/`: base, profile, effects and appearance styles.
- `js/main.js`: initialization order.
- `js/config.js`: optional profile quote, Discord ID, public Supabase endpoint/key, idle timeout.
- `js/theme.js`, `js/landscape.js`, `js/ambient.js`, `js/performance.js`: sky palette, scene, particles and render budget.
- `js/entry.js`: standalone entrance transition and local returning-visitor greeting.
- `js/discord.js`, `js/visitors.js`, `js/interactions.js`: presence, counter and interactions.

## Optional quote

Set `PROFILE_QUOTE` in `js/config.js` to a text string to show the centered, unboxed quote below the profile status. Leave it empty to hide the element without reserving space. The website no longer contains music players or audio files in the current branch.

## External services

Lanyard supplies Discord presence. Supabase uses its existing public endpoint and publishable key. Database policies are not included. Local HTTP testing can register a visitor in the live counter. Never add private credentials or service-role keys to this public repository.

## Scene brightness

Auto adjusts background shading from the local hour and sky palette's relative luminance. Light preserves the original scene; Dark reduces brightness regardless of time. The selected mode is stored only in localStorage.
