# Cutroom

A release tracker for an independent film and music studio. [Open the live app](https://adityaax14.github.io/cutroom-studio/).

![Cutroom release tracker with a film spotlight, production counts, and a searchable catalog](docs/preview.webp)

## Try it

Open **The Last Transmission**, change its release date, then find it in **Release calendar**. Use **New release** to add your own title, credit, format, status, artwork, destination, and production notes.

The catalog supports search, upcoming and past views, status and format filters, sorting, and CSV export. Press **Ctrl/Cmd + K** to search. On phones, the calendar becomes a monthly agenda.

Ten fictional releases are dated relative to your first visit. Changes persist in local storage in that browser. Each visitor gets their own catalog. Upcoming includes today, and past releases are ordered most recent first.

## Run locally

Use Node.js 22.12 or later.

```sh
npm ci
npm run dev
```

Open the address printed by Vite, normally `http://localhost:8443`. Run `npm run build` to type-check and create the production build, then `npm run preview` to serve it.

## Design and build

I built Cutroom with React, TypeScript, Vite, Tailwind CSS, and Lucide icons, using Codex for implementation and testing. Original ImageGen artwork gives each release a visual identity across the spotlight, catalog, and detail view. I paired a cinematic still with a compact table so a producer can spot a project, check its status, and edit it in a few clicks. Next I’d add a shared studio catalog with a named owner for each release.

The [artwork notes](docs/artwork.md) include the generation prompts and finished asset locations. DM Sans and Instrument Serif are bundled with their [font licenses](public/fonts).
