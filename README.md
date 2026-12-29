# The Interactive Library

Tanishk Deore's portfolio: six books on a lamplit desk. Hover to slide one out, press **Read**, and it opens where it lies.

## Run

Needs Node 20.19+ or 22.12+.

```
npm install
npm run dev        # http://localhost:5173
npm run build      # checks types, writes dist/
npm run preview    # serves dist/ with the production security policy
```

`dist/` is a static site. Any static host works, including one that serves it from a sub-folder.

## Put your photo in the frame

Replace `public/photo.jpg` with your own picture, keeping the name. Any size or shape works: it is cropped to a portrait, favouring the upper part, where faces are. Around 900 x 1200 pixels is plenty.

The name under it, and the GitHub and LinkedIn lines on the card, are in `src/data/profile.ts`.

## Edit the content

Everything a visitor reads is in `src/data/`. The books, the text view, the detail pages and the plain edition are all generated from it.

| File | Holds |
| --- | --- |
| `titles.ts` | The six book titles |
| `profile.ts` | Name, headline, photo, education, contact links, resume link, the card |
| `projects.ts` | Projects; each entry gets its own spread and a page of its own |
| `experience.ts` | Privafy engineering stories |
| `achievements.ts` | Awards and leadership |
| `skills.ts` | Skill groups |
| `books.ts` | The six books: covers, order and page layouts |
| `maps.ts` | The interactive maps on the project pages: parts, and journeys through them |
| `diagrams.ts` | The simple diagrams printed in the books |

- **Resume:** put the PDF in `public/` and set `resume` in `profile.ts` to `'./your-file.pdf'`.
- **New project:** add an entry to `projects.ts`. Only a few fields are needed; everything else on its page is optional.
- **Unwritten details:** an empty `role`, or a section with `pending`, prints as a pencil note. Fill it in and the note goes away.
- **Page overflow:** in development the console warns when a page has more text than fits.

## Project pages

What "Explore in detail" opens is built from the same entry in `projects.ts` (or `experience.ts`, `achievements.ts`):

- `screens`: pictures for the laptop, 1280 x 800, in `public/images/`. With `terminal` instead, the laptop types those lines.
- `cloth`: the colour of the leather on that page.
- `figures`: numbers under the title. Keep to ones that can be checked.
- `shelf`: the technologies as books, each with what it does.
- `detail`: the chapters. A chapter can hold `paragraphs`, a `map` from `maps.ts`, a working `demo`, `items`, `fixes` (what broke, and the fix) or a `figure`.
- A new demo is a component in `src/ui/case/demos/`, registered in `Demo.tsx` and in `DemoId` in `src/data/types.ts`.

Team projects say which parts were mine, going by the commit history. Facts on these pages were checked against the repositories in December 2026.

## Tune the look

`src/config/scene.ts` has every dimension, colour, light and timing. The ones most worth trying:

- `TIMING`: seconds for each animation.
- `LIGHT.lamp`: brightness of the desk lamp. `LAMP.source` is where its light comes from: higher up is softer and more even. `LIGHT.lampAtRest` leaves it glowing before a book is opened.
- `SPOTLIGHT`: size and strength of the light that follows the cursor.
- `PORTRAIT`: size and place of the photograph, pen holder and card.

The project pages and the plain edition share the leather, brass and type in `src/styles/night.css`; their layout is in `case.css`, the demos in `demos.css`.

## How it fits together

- `src/state/`: the state machine (`store.ts`), the URL format (`router.ts`) and the navigator, which walks the scene towards whatever the URL says, one transition at a time.
- `src/world/`: the Three.js scene. `World.ts` directs; the desk, books, pages and textures are separate modules.
- `src/ui/`: React overlays and the plain edition. Project pages are in `src/ui/case/`.
- `src/audio/`: sounds synthesised in the browser, off by default.

The library behind the desk is a rendered picture, with a short clip for the engineer who moves. Both are in `public/scene/`, with their sources and licences in `CREDITS.md` there. To change the room, edit the Blender 4.5 scripts in `tools/room/`, run `node tools/room/fetch.mjs` for the free models they use, and follow the notes at the top of `render.py`.
