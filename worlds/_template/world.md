---
id: your-world-id
name: Your World Name
status: planned
brief: One or two sentences describing the look. Required when there is no reference image.
reference_images:
  - docs/images/Your-Theme.jpeg
ui_reference: docs/images/Game.png
---

# Your World Name

Replace every placeholder. Keep the front matter format: `key: value` lines and `- item` lists only.

A reference image is optional and is inspiration only. With one, list its file name under `reference_images` (files live
in `docs/images/`). Without one, delete the list item, leave `reference_images:` empty, and write a `brief:` of
40+ characters. The rest of this document still applies.

A finished world has three things that bring it to life, each with its own section below: a **Globe view** (its planet seen
from space), a **Sky** (its diorama backdrop) and **Characters** (animated actors). `npm run validate:worlds` requires all
three once the world is `built`.

## Concept

One or two sentences. What is this place and how should it feel?

## Reference image notes

For each file in `reference_images`, say what to take as inspiration (mood, palette, silhouettes, materials, lighting) and
what to ignore. The image guides the look; it is never copied or traced, and every model stays original. With no image,
describe the look in words here: shapes, materials, colours, mood, and comparable places or games.

- `Your-Theme.jpeg`: ...

## Cinematic and visual inspiration

Name the films, games, paintings or real places that inspire this world. Models stay original: these are mood and
silhouette references only. Add 3 or more bullets, each saying what to borrow (shapes, materials, light, mood).
`npm run validate:worlds` requires this section once a world is `built`.

- **Setting:** ... (for example "Blade Runner 2049: towering glass, orange haze, neon rain")
- **Landmarks:** ...
- **Mood and light:** ...

## Globe view

How the world looks from space (the World map). All worlds share one continent shape; yours supplies the colours in
`library.json` `globe`: `space`, `ocean`, `land`, `coast` (the lit coastline), `ice`, `atmosphere`, `stars` and a slow `spin`.
Describe the planet in a few sentences with hex values, for example "a midnight planet: black-violet ocean, lavender land,
burning orange coasts, an indigo atmosphere". Make it feel like the same place as the diorama and unlike every other world.

## Palette

| Role                  | Hex       | Notes                               |
| --------------------- | --------- | ----------------------------------- |
| sky / background      | `#000000` |                                     |
| ground                | `#000000` |                                     |
| base (building walls) | `#000000` |                                     |
| accent                | `#000000` | region accents rotate hue from this |
| glow                  | `#000000` | emissive windows, lamps             |

## Lighting and atmosphere

Key light direction and colour, fill, fog, time of day, bloom, particles.

Changes view glow (`changeGlow` in each scene palette): how strongly changed resources glow when the Changes dropdown
tints them. Bright scenes keep the default 0.16; dark scenes (night, deep water) use about 0.06 to 0.1 so tinted
models keep their own colours.

## Sky

The fixed backdrop behind the diorama (`library.json` `sky`). Give three gradient colours (`top`, `horizon`, `bottom`) and at
least one feature that suits the place: a `sun` or `moon` (colour, halo, size, direction), `clouds`, `stars` or a low `mist`.
Examples: a bright blue sky with a sun and slow clouds; a dark night with a pale moon, 600 stars and teal mist; a violet
dusk with two moons. Say what it feels like and name the film, game or place it borrows from. An optional `nightSky` goes
with an optional `nightScene`.

## Camera

Default angle, zoom limits, any framing notes.

## Ground and props

Ground treatment (grass, cobblestone, water...), repeatable props (trees, lamps, vehicles...), ambient
animation. Props are decoration only and never represent AWS resources.

## Characters

Who lives here: 3 to 6 animated actors (`actor:*` in `resources.md`, `library.json` `ambient.actors`). They walk, drive, fly or
swim along routes the engine plans, are never selectable and never stand for AWS resources. Choose at least two kinds:

- `walker` on sidewalks, lanes or empty lots (motions: stride, trot, shamble, stalk, lumber, skitter, float)
- `vehicle` in traffic lanes (cruise)
- `flyer` in the sky (glide, flutter, float)
- `swimmer` in water (swim, glide)

Name each one, say where it moves and how it moves, and what film, game or real place inspired it (for example "the stark
cemetery walkers of Night of the Living Dead"). Design every character from scratch: borrow silhouette, palette and gait only.
Actor models are built from named parts (body, legs, arms, wheels, wings, tail) that the engine animates, and never share a
file with another world.

## Model style guide

Polygon budget per model, texture size, material count, scale (1 unit = 1 metre), pivot at base centre,
+Y up, export as GLB with Draco/meshopt where it helps.
