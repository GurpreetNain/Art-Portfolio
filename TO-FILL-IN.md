# What only you can fill in

The site is complete and works as it stands. Everything below is a gap I
couldn't fill honestly from your Instagram, Wix site and Substack. Each item
says which file to change. After you save, the site updates the next time it
builds.

---

## 1. Two settings (`site.config.mjs`)

- [ ] **`email`**: the address you want people to write to. While it's blank
      the Contact page shows only Instagram and Substack.
- [x] **`url`**: set to `https://gurpreetnain.com`.
- [ ] **Publishing**: move the site to Vercel at gurpreetnain.com (README, sections 3 and 5, and DEPLOYING.md).

## 2. The facts about each painting (`artworks.json`)

None of the 41 works has a **medium**, **dimensions** or **availability** yet.
Only the six works with Wix poems have a **year** (2023). Blank fields simply
don't appear on the page, so fill in whatever you know, whenever you like.

```json
"year": "2024",
"medium": "Acrylic on canvas",
"dimensions": "60 Ã— 90 cm",
"available": "yes"          â† "yes", "no", "sold", or leave "" to say nothing
```

## 3. Titles I made up (please confirm or rename)

These works had no title anywhere I could find, so I gave each a quiet working
title. To rename one, change its `"title"` and leave its `"slug"` alone. The
slug is the web address, so changing it breaks links people have shared.

| Room | Working titles |
|---|---|
| I Â· Swans | Still Water Â· Swan on Gold Â· Migration |
| II Â· Altitude | The Ridge Â· Prayer Flags Â· Red Peak, Blue Sea Â· The Horizon Pretends |
| III Â· Fragments | Faces in Coffee Â· Faces in Indigo Â· Three Heads Â· Theory |
| IV Â· Midnight Lore | Astronaut in the Ocean Â· Phoenix Â· Jellyfish Â· Two Whales Â· The Sky Is a Sea |
| V Â· Illusions | Dusk Boulevard Â· Gold, Sitting Â· From My Window Â· Still Life with Bottles |

Also check:
- **Two Worlds Colliding** is the name of your essay. I gave the same name to
  the red horse painting that is its cover image. Is that the painting's real
  title?
- **Yin Yang Within** comes from your Instagram caption, not from a title you
  gave it yourself.

## 4. Pairings I chose (please check they feel right)

- **The Horizon Pretends** shows the Marine Drive passage from *Two Worlds
  Colliding* as its note.
- **The five rooms** are my grouping of your work. Three names come from your
  Instagram highlights ("midnight lore", "illusions", "fragments"). "Swans"
  and "Altitude" are mine, for the swan paintings and the mountain paintings.
  Each room opens with a line of your own writing; see `rooms.json`.
- The **Midnight Lore** room opens with your bio line, *"fu\*k normal, I want
  magic."* Change it in `rooms.json` if you'd rather keep it off the site.

## 5. Words I drafted for you (rewrite freely)

These pages contain sentences I wrote by stitching together phrases from your
essays and bio. They should sound like you, and only you can make them right:

- **About** (`src/pages/about.astro`): the three short paragraphs. The lab
  bench and the watercolour set come from your essay. I kept your employer's
  name off the page on purpose.
- **Reading Room** (`src/pages/reading-room.astro`): the introduction, and the
  subscribe invitation at the bottom.
- **Contact** (`src/pages/contact.astro`): the one-line invitation.

## 6. Better photographs (the biggest improvement left)

Most paintings come from WhatsApp copies, which are about 1280 pixels wide.
They look fine in the rooms, but the full-screen viewer runs out of detail when
you zoom in. If you can photograph the paintings again, or find the original
camera files:

- shoot in soft daylight, straight on, with the whole canvas filling the frame
- drop each file into `artworks/` using the **same file name** it has now
  (for example `artworks/the-ridge.jpg`), replacing the old one

Everything else (sizes, formats, colours, the blurred preview) is redone
automatically.

## 7. Left out on purpose

So the rooms hold only your own compositions, I didn't include:

- fan art: the *A Star Is Born* piece, the F1 Silverstone piece and the
  *Top Gun* poster
- pencil sketches and studies
- duplicate photos of the same painting

Any of these can be added the same way as a new painting (see the README).

## New paintings added (working titles, change any you like)

Ember Mountain · The Embrace · The Face in Yellow · Man with a Glass · The Offering · The Butterfly and the Wave · Fly · Where the River Rests · A Roof at Golden Hour · Divine · Silverstone · Sun and Moon

Ember Mountain and The Embrace were taken from Instagram screenshots, so they're lower resolution. Send the original photos to sharpen them.
