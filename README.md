# Portfolio: the ASCII climb

Personal site of Avishek Shrestha, told as one night's climb from Kathmandu at dusk to a summit at dawn.
Every scene is drawn in text, by code. Built with React, TypeScript, Tailwind CSS and Vite.

You are the `@`. Scrolling walks it up the trail: valley, prayer flags, chautara, hillside town, storm, high camp, summit.
A rhododendron grows at the top, and every lamp on it opens another screen: a sliding game, a Bagchal board, the skills as constellations and a line of prayer flags.

## How it works

- `src/scene/shaders.ts` paints the world in WebGL 2 at one pixel per character, then a second pass turns each pixel into a character that fits its shape.
- `src/scene/engine.ts` runs the loop, sizes the grid and drops to fewer characters on slow devices.
- `src/scene/glyphs.ts` is the part every screen shares: the character grid, the atlas and the typing pass.
- `src/scene/path.ts` holds the trail and maps the scroll position to a place on it.
- `src/story.ts` decides which stop each project and achievement belongs to.
- `src/branches/` holds what the summit tree opens, one folder each. `stage.ts` runs their drawings.

The scenes are decoration: all the content is real text on top. With reduced motion set, each stop is one still picture. Without WebGL 2 the page is plain text on a dark sky.

Easter eggs: the Konami code, "Make a wish", or `wish()` in the console. The moon shows tonight's real phase.

Earlier versions are in git history: the Windows 11-style desktop up to `c953697`, the night-sky page at `c964cdb`.

## Scripts

```bash
npm install
npm run dev      # start dev server
npm run build    # type-check and build
npm run lint     # eslint
```

## Content

Projects and achievements are found at build time:

```
src/content/projects/<slug>/meta.json       + optional media
src/content/achievements/<slug>/meta.json   + media (a `thumb.*` image is used as the cover)
src/content/jobs/<slug>/meta.json
```

Add a folder with a `meta.json` and rebuild; no code changes are needed. A new project lights another window in the town.
A new achievement goes to the trail (2024 and earlier), the chautara (2025) or high camp (later). To choose the stop yourself, add its folder name to `PLACES` in `src/story.ts`.

To grow the tree, add an entry to `BRANCHES` in `src/branches/index.ts`; another lamp lights, up to six.
To hang another prayer flag, add a line to `src/branches/flags/facts.ts`. The constellations follow `STACK` in `src/story.ts`.

Project `meta.json` fields: `name`, `title`, `description`, `technologies`, `githubUrl`, `liveUrl`, `playStoreUrl`, `order`, `status`, `draft`.
Job `meta.json` fields: `title`, `company`, `type`, `start`, `end`, `order`. A `start` with no `end` is a current job; jobs show at high camp.
Set `"draft": true` to hide a project. Links to `example.com` or to a code host with no repository (`https://github.com`) are treated as placeholders and not shown.
