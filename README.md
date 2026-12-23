# personal-site

Personal site: React + Vite, shadcn/ui (Tailwind v4), d3 and React Router.

```sh
npm install
npm run dev    # http://localhost:5173
npm run build  # outputs dist/
```

- Content (name, location, links, jobs): `src/profile.js`
- Tabs: "Work", "About" (from `src/profile.js`), plus each entry in `src/sections.js`
- Posts: one Markdown file per post in `src/content/<tab>/`, for example `src/content/ramblings/first-post.md`:

  ```md
  ---
  title: First post
  date: 2026-12-23
  ---

  Body in Markdown.
  ```

  Add `draft: true` to show a post only in `npm run dev`.
- Career timeline: `src/components/Timeline.jsx` · palette (cool paper and ink, navy accent; deep navy dark mode): `src/index.css`

## Deploy

Pushing to `main` runs `.github/workflows/deploy.yml`, which builds the site and publishes it to GitHub Pages at `https://<user>.github.io/<repo>/`. In the repo's Settings → Pages, set Source to "GitHub Actions" once.

The site uses real URL paths (`/ramblings/first-post`). The workflow copies `index.html` to `404.html` so those paths load on Pages.
