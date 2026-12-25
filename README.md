# Cutroom

A release workspace for an independent AI film and music studio. [Open the live app](https://adityaax14.github.io/cutroom-studio/).

![Cutroom release tracker with a film spotlight, production counts, and a searchable catalog](docs/preview.webp)

## What it does

- **Release tracker & 3D deck:** Animated **Spotlight** marquee (`View release`, `Make promo`, spinning vinyl showcase), analog split-flap status counters (`In production`, `Scheduled`, `Released`), WebGL wavy aurora backdrop, cursor-tilting **3D Cards** view and frosted **List** ledger, search (`Ctrl/Cmd + K`), format/status filters, sorting, and CSV export.
- **Main-page ambient soundtrack (`Turn off` anytime):** Synthesized original Web Audio score (*End of the World · Doomsday*) with switchable studio mix (*Pulse*) and a 1-click **Turn off** / **Music on** control in the topbar that pauses automatically when entering the 3D Studio.
- **Editorial release calendar & month slate:** Custom slate backdrop with artwork-backed calendar cards, `All / Film / Music` filtering, `+` quick-scheduling on any day, and a live **Month slate** sidebar (powering the mobile agenda).
- **One-click cinematic promo studio:** Generates animated 6-second promo teasers directly from any release's artwork, title, credit, and date across 3 visual templates (`Premiere`, `Offset`, `Contact sheet`) and 3 aspect ratios (`Landscape 16:9`, `Portrait 9:16`, `Square 1:1`), with client-side WebM/MP4 video export and announcement card download/sharing.
- **Interactive 3D studio & audio deck:** Inspect releases as interactive Three.js objects (`Vinyl`, translucent `Cassette`, or unwinding `Film reel`) with cursor-reactive lighting, plus a hardware-inspired Web Audio mixer featuring a rotary volume knob, bass-cut and lo-fi filter switches, decoded waveform scrubbing, live stereo VU meters, keyboard shortcuts (`J` / `K` / `L` / `Space`), and local audio file loading alongside the bundled demo track (`pulse.mp3`).
- **Cinematic filmstrip timeline & cue sheet:** Horizontal sprocket-hole filmstrip with artwork-tinted frames, timecode ticks, a vertical `TODAY` playhead, zoom controls, drag-and-drop rescheduling with confirmation, and an interactive **Cue sheet** card grid with `Locate`, `Reschedule`, and `Open` triggers.
- **Cutroom Copilot (`Ctrl/Cmd + J`):** Zero-key natural-language command palette for querying upcoming/past releases, previewing schedule drafts (`chrono-node`), and generating YouTube titles, descriptions, hashtags, and Instagram posts locally (and enhancing with Chrome's on-device `LanguageModel` API when available).
- **Release launch sequence & dynamic theming:** Marking a release as `Released` triggers a skippable `NOW LIVE` screening-room projector reveal leading into the shareable announcement card, while each release's detail view, promo studio, and 3D desk adapt dynamically to colors sampled from its cover artwork.

## Try it

1. Open **The Last Transmission** from the spotlight or catalog to see artwork-driven theming, then launch **Make promo** to switch templates/aspect ratios and export a video or announcement card.
2. Open **3D studio** (or click **Studio** in the sidebar) to spin the 3D Vinyl, Cassette, or Film reel, play the mix, and toggle the **Bass cut** and **Lo-fi** switches.
3. Visit **Timeline** to drag a release frame onto a new date, or press **Ctrl/Cmd + J** to ask **Cutroom Copilot** (`Show releases next week`, `Generate five YouTube titles for Stillwater`, or `Schedule a new single for next Friday`).
4. Mark a scheduled release as **Released** in the editor to trigger the `NOW LIVE` screening-room launch sequence.

Thirty-two sample film and music releases are dated relative to your first visit, and changes persist in `localStorage` in your browser.

## Run locally

Use Node.js 22.12 or later.

```sh
npm ci
npm run dev
```

Open `http://localhost:8443` (or the address printed by Vite). Run `npm run build` to type-check (`tsc --noEmit`) and build the production bundle into `dist/`, then `npm run preview` to serve it locally.

## Design and build

Built with React 19, TypeScript, Vite, Tailwind CSS, Three.js, `chrono-node`, and Lucide icons. Cutroom pairs an understated dark editing-room dashboard with tactile hardware controls, real canvas/WebGL rendering, and zero-key client-side workflows so every feature works on desktop and mobile right out of the box.

The [artwork notes](docs/artwork.md) document the studio asset prompts and paths. DM Sans and Instrument Serif are bundled with their [font licenses](public/fonts).
