# Portfolio — v2 "after dark"

Personal site of Avishek Shrestha: one quiet, night-sky page, built with React, TypeScript, Tailwind CSS and Vite.

- **Hero**: a live starfield with shooting stars, the real moon phase over Kathmandu tonight, and the local time there.
- **The constellation**: projects are bright stars and their technologies are small ones. A tool used by more than one project becomes a shared star, so the chart shows how the work connects. The layout comes from a small deterministic force simulation (`src/lib/constellation.ts`).
- **Logbook**: awards and certificates, grouped by year, with a photo lightbox.
- **About** and **Contact**.

Easter eggs: click the moon, try the Konami code, or open the console.

The Windows 11-style desktop (v1) is still in git history: see commits up to `c953697`.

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
```

Add a folder with a `meta.json` and rebuild; no code changes are needed.

Project `meta.json` fields: `name`, `title`, `description`, `technologies`, `githubUrl`, `liveUrl`, `order`, `draft`.
Set `"draft": true` to hide a project. Links to a bare domain (`https://github.com`) or `example.com` are treated as placeholders and not shown.
