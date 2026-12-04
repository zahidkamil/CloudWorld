---
name: create-cloudworld-world
description: Create, extend, or validate a CloudWorld world (theme library). Use when asked to add a new world from a written description (an image is optional), to write or edit how AWS resources look in a world, to build a world's Blender models, or to validate worlds/<id>/ libraries.
---

# Create a CloudWorld world

A world is an instruction-set library in `worlds/<world-id>/` plus generated assets in
`public/worlds/<world-id>/`. The renderer is world-agnostic: it reads `library.json`. Adding a world
never needs renderer code changes.

Read `worlds/README.md` for the folder layout and the entry format. Built examples:
`worlds/modern-city/` (`docs/images/City-Theme.jpeg`) and `worlds/haunted-world/`
(`docs/images/Haunted-Theme.jpeg`). `worlds/aqua-world/` is an unbuilt instruction set (`status: planned`, no card in
the app) that shows what the concept step writes.

## Running it as a Kiro Workflow

The recipe `.kiro/workflows/create-world.workflow.json` runs this skill in background steps with three agents in
`.kiro/agents/`. Enable Workflows first (Workspace Configuration, then Workflows), then ask Kiro to run `create-world` or type
`/workflow-run`.

| Step                             | Agent                      | What it does                                                                                               |
| -------------------------------- | -------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `concept`                        | `world-builder`            | Writes `world.md` and `resources.md`, then pauses for your review                                          |
| `resources`                      | `world-resource-builder`   | Builds the AWS resource landmarks (`structure:*`, `family:*`, services, EC2 tiers) in `resource_models.py` |
| `background`                     | `world-background-builder` | Builds the moving characters, props, fill terrain, sky and planet in `background_models.py`                |
| `assemble`                       | `world-builder`            | Writes `build_library.py` from both files, `library.json` and the legend thumbnails                        |
| `integrate`, `inspect`, `verify` | `world-builder`            | Registers the world, captures the preview, runs the review hooks and every check                           |

Inputs:

- `description`: one or many sentences describing the world, for example "A cozy mushroom village under giant glowing toadstools,
  with lantern-lit paths and a misty forest floor."
- `referenceImage`: a file name inside `docs/images/`, or `none` (an empty value also means no image). An image is
  optional and inspiration only: the description alone is enough.
- `awsIconInspiration` (optional): `yes` lets the resource builder take each service's motif from the official AWS Architecture
  Icons in `third_party/aws-icons/` (gitignored, not redistributed). Empty or `no` skips them. Models never reproduce an icon,
  glyph or logo.

The first step deduces the world name and id from the description (a name in the description wins), creates the branch
`world/<id>` from the latest `origin/main` (it stops and asks if the working tree has uncommitted changes), writes the instruction set, and
pauses so the user can review `worlds/<id>/resources.md`. The next steps build models, integrate the world, then run the inspection
hooks (`.kiro/hooks/visual-review-playwright.json`, `.kiro/hooks/blender-model-review.json`, and the save-time checks), and finally
run the full test suite. You can also follow the same steps by hand with `/create-cloudworld-world`.

## Inputs to collect first

1. **World id and name.** When the user only gives a description, deduce them: 1 to 3 words in Title Case for the name, kebab-case
   for the id, not already used under `worlds/` or `public/worlds/`. A name in the description wins.
2. **Style source.** Either:
   - **A reference image** in `docs/images/` (optional, and inspiration only: it guides mood, palette, silhouettes and
     lighting, and is never copied or traced). Write its exact file name, for example
     `docs/images/Aqua-Theme.png`, under `reference_images` in `world.md`. The validator fails if a listed file
     does not exist.
   - **A written brief** when there is no image. Put a `brief:` line (40+ characters) in the front matter and
     describe shapes, materials, colours and mood in `world.md`. Ask the user for details if they gave only a name.
     A world needs one of the two. An image is never required.
3. Optional written notes from the user (mood, colours, things to avoid).

## Workflow

1. **Scaffold.** Copy `worlds/_template/` to `worlds/<id>/`. Set `id`, `name`, `status: planned`, and
   `reference_images`.
2. **Study the style source.** Read each reference image with `read_file` (if there is one) as inspiration. Fill in `world.md`: concept,
   notes per image (what to take as inspiration, what to ignore), the **Globe view** (planet colours seen from space), palette with hex
   values, lighting, the **Sky** (gradient plus a sun, moon, clouds, stars or mist), camera, ground and props, the **Characters** who
   live there, model style guide. Be concrete. Another person should be able to model from it. With no image, the brief and
   the film and place inspirations carry the look.
3. **Write the resource list with vivid imagery.** Fill `resources.md`. Every entry is one line:
   ``- `<key>` | model: `<file>.glb` | planned | <how it looks>``.
   - Required: 4 `structure:*` entries and 12 `family:*` entries.
   - Add about 10 key services (EC2, S3, RDS, DynamoDB, Lambda, load balancer, NAT, internet gateway,
     security group, IAM role, KMS) so the most recognizable resources stand out.
   - Add the four EC2 size tiers `aws_instance.tiny|small|large|huge`. The renderer picks one from
     `instance_type`, so a `t3.micro` and an `m5.2xlarge` look clearly different (for example a walk-up versus a
     supertall, or a cottage versus a castle).
   - Add 6 to 8 `fill:*` entries for **ambient terrain**: the models that fill the empty ground between districts so no slab looks
     bare (City: dingbats, offices, warehouses, parking, palm groves, a skyline; Haunted: graveyards, mausoleums, cypress, ruins, a
     castle ridge). Include at least one `edge` silhouette and several `open` items. They are decoration and never resources.
   - Add 3 to 5 `prop:*` entries for street life (vehicles on the lanes, carts or pumpkins on the sidewalks,
     shops or graveyards on empty lots). Props are decoration and never stand for resources.
   - Add 3 to 6 `actor:*` entries for the **characters** who live in the world: animated walkers, vehicles, flyers or swimmers
     (City: pedestrians, taxis, dogs, gulls; Haunted: zombies, Dracula, vampires, bats, a witch). Use at least two kinds. Write each
     as a character sheet: who it is, silhouette, clothes or body, palette colours, one or two signature details, what glows, where
     it moves and how (stride, shamble, glide, swim), and the film, game or place that inspired it. Borrow silhouette, palette and gait
     only; every character is an original design and no actor file is shared with another world. Actors are decoration and never
     stand for resources.
   - **Every look is vivid, concrete imagery (40+ characters; the validator enforces it).** Imagine the place
     first: what kind of town or realm is this, who lives there, what is lit at night? Then write each resource
     as a small scene: silhouette (tiers, roofs, towers, domes), materials and colours from the palette, three
     or four signature details, what glows, and a short metaphor for the AWS job ("a food truck that opens only
     when invoked", "a sealed crypt whose iron key never leaves"). Databases are big and round or industrial
     (domes, rotundas, tank farms, cauldrons). Plumbing (route tables, associations, EIPs) is small street
     furniture. `worlds/modern-city/resources.md` and `worlds/haunted-world/resources.md` are the examples to
     match.
   - **Draw on movies, games and real places.** Before writing, pick 4 to 6 inspirations that fit the brief (for example a
     horror film for a haunted world, a sci-fi film for a neon city, a travel photo series for a lagoon village).
     Add a `## Cinematic and visual inspiration` section to `world.md` (3+ bullets: what to borrow, such as shapes,
     materials, light, mood), then end most looks with `Inspired by <specific film, game or place>.` Name concrete things
     (a building, a scene, a set), not genres. Models stay original; inspirations are references, never copied artwork.
     The validator needs the section and an `Inspired by` on 60% of entries once the world is `built`.
   - Keep each look consistent with the style source and distinct from every other world: new silhouettes, never a
     recolour of another world's model.
   - Let the user adjust the list before building models. This list is where users say how each AWS
     resource should look in their world.
4. **Validate the text.** Run `npm run validate:worlds`. Fix every error.
5. **Check Blender.** The save hook `validate-glb-on-save` and the `blender-model-review` hook describe the checks. Call `blender/get_scene_info` (always allowed). Then `get_addon_status` and
   `execute_blender_code` need approval under the current permissions. Ask once for exactly what is needed.
   Never edit `permissions.yaml` or broaden permissions.
6. **Build models with the Blender MCP.** In the workflow the models come in three files. `resource_models.py` holds the resource
   landmarks (written by `world-resource-builder`) and `background_models.py` holds the characters, props, fill, sky and globe
   (written by `world-background-builder`). `build_library.py` reads both and writes `library.json`. Their exact contracts are in the
   two agent files. Done by hand, one `build_library.py` is fine. Write `worlds/<id>/blender/build_library.py` using the shared kit
   `worlds/_shared/blender/cw_kit.py` (copy the structure of `worlds/haunted-world/blender/build_library.py`):
   one factory function per model file, a `MODELS` map from resource key to `(file, scale)`, a `PROPS` list,
   an `AMBIENT_ACTORS` list (one dict per placement, as Haunted's `actor_models.py` does for its monsters), a `SKY_CFG` and a `globe`
   block, then `kit.build_all(...)` and the `library.json` write. Run it with `execute_blender_code`
   (`exec(compile(open(p).read(), p, 'exec'))`, stdout redirected; print only the export table).
   Kit conventions, checked by `npm run validate:glb`:
   - Blender Z is up and fronts face -Y. The exporter writes glTF +Y up, so models stand upright in the app
     with no extra rotation.
   - 1 unit = 1 m, pivot at base centre, footprint about 5.8 x 5.8 (the app scales landmarks by about 0.42 to
     fit a 3.2 m lot). Budget about 1,500 triangles per landmark, 2,500 for a hero model.
   - The shared kit automatically adds the **CloudWorld resource signature** to every selectable resource GLB: a dark octagonal
     base with a thin neon ring. It skips files named `fill-*`, `prop-*` and `actor-*`, so scenery never looks selectable. Do not
     disable or imitate this base on decorative models.
   - **Characters** are `actor-*.glb` files built from separate named parts. Mark each moving piece with `k.part("legL", ...)`
     (names are letters and numbers: `body`, `legL`, `legR`, `armL`, `armR`, `wingL`, `wingR`, `tail`, `wheel...`). The kit keeps
     those parts, and the engine instances and animates them in code (no skeletal clips). Face the actor toward -Y like every
     model. Copy the part layout of the closest `actor_*` factory in `worlds/haunted-world/blender/actor_models.py`, then design the
     character from scratch. Each new actor type costs one instanced draw call per animated part, so keep them simple.
   - At most three materials, shared by every model: `paint` (vertex colours carry every painted colour),
     `glow` (warm emissive) and `neon` (accent emissive). Meshes are joined per material, so a model costs at
     most three draw calls. Keep emissive strength near 1 so colours stay saturated after tone mapping.
   - Draco compression (the app self-hosts the decoder in `public/draco/`), no UVs, cameras, lights or
     textures. Aim for under 40 KB per model, 3 MB per world.
   - For each model, import the exported GLBs into a lineup and `look` from at least two angles. Compare with
     the reference and the `resources.md` imagery. Fix obvious problems.
   - Change each entry status from `planned` to `built`.
     Build `family:*` and `structure:*` entries first, then key services, tiers and props. A missing model is
     allowed while the world is `in-progress`; the renderer falls back to a procedural shape.
7. **Render the visual model legend.** Run `worlds/_shared/blender/render_legend.py` through Blender MCP after the GLBs are
   final. It reads each built library and renders one transparent 256 px PNG per unique resource model (never props/fill/actors) into
   `public/worlds/<id>/legend/`. Convert those PNGs to 144 px transparent WebP (`cwebp -q 86 -alpha_q 92 -resize 144 144`), then delete
   the temporary PNGs. The left **Model legend** uses these exact thumbnails; `validate:worlds` fails if one is missing.

8. **Write `public/worlds/<id>/library.json`** (the build script does this). It holds:
   - `models`: each key to `{ file, scale, yOffset, height }`. `height` is measured at export; labels and the
     selection beacon sit above it.
   - `scene` (and optional `nightScene`): background, ground, earth, base, roof, accent, glow, sky and ground
     light, key light and intensities, decor, fog, and `changeGlow`. The renderer reads these, so no palette lives in code.
   - `changeGlow` sets how strongly the **Changes view** tint glows on a changed model (the dropdown that tints what a
     plan adds, modifies, removes or replaces). Base it on the environment, one value per scene palette:
     - Bright daylight scenes keep the default 0.16 (omit the key), as Modern City does by day.
     - Dark scenes (night skies, deep water, dim caves) use about 0.06 to 0.1. In the dark the glow outshines the lit
       paint, so a higher value turns changed models into flat glowing silhouettes and hides their own colours.
       Haunted World and Modern City's night preset use 0.08.
     - `npm run validate:worlds` fails when a scene with a dark background (relative luminance below 0.05) leaves
       `changeGlow` above 0.12. Set it in `build_library.py` too, so a rebuild keeps it.
   - `streets`: road, sidewalk, optional lane marking and crosswalk, lamp post and glow, `lightPools` for dark
     worlds, optional street-tree colours. Every district gets a ring road with these colours.
   - `props`: `[{ file, placement: road|sidewalk|lot, perDistrict, scale }]`, placed deterministically.
   - `fill`: `{ path: { color, width }, density: { edge, open }, items: [{ file, zone: edge|open|any, weight, scale }] }`. Ambient terrain:
     paths link the districts of each island and items are scattered on the free ground (never on a district). Keep each item's footprint
     under about 2.4 world units after scaling (the cell size), and check the draw-call count stays under 600.
   - `globe`: the planet seen from the World map: `{ space, ocean, land, coast, ice, atmosphere, stars, spin }`. The first seven are
     `#rrggbb` colours, `spin` is slow degrees per second. All worlds share one continent shape; the palette makes it yours.
   - `sky`: the fixed backdrop: `{ top, horizon, bottom }` plus at least one of `sun` or `moon` (`{ color, halo, size, direction }`),
     `clouds` (`{ color, count, opacity, speed }`), `stars` (`{ color, count, size, opacity }`) or `mist` (`{ color, opacity }`). Optional
     `nightSky` goes with an optional `nightScene`.
   - `ambient.actors`: the characters, `[{ file: "models/actor-*.glb", kind, placement, perDistrict, speed, scale, when, motion, wander }]`.
     Kinds limit the rest: `walker` (sidewalk, lane or lot; stride, trot, shamble, stalk, lumber, skitter or float), `vehicle` (lane;
     cruise), `flyer` (sky; glide, flutter or float), `swimmer` (water; swim or glide). `when` is `always`, `day` or `night`. Use at
     least 3 actors of at least 2 kinds, one `actor:*` entry in `resources.md` for each file, and check the draw-call count stays under 600.
   - `npm run validate:worlds` fails a built world that lacks a sky (gradient plus one feature), a complete globe palette, or 3+ actors
     of 2+ kinds backed by 3+ `actor:*` entries.
   - camera and lighting settings from `world.md`. Keep values in sync with the doc.
     Run `npx prettier --write public/worlds/<id>/library.json` after every rebuild so `npm run format:check` passes.
9. **Register the world** in `src/themes/worlds.ts` (`ALL_WORLDS`: name, tagline, blurb, accent colour, `available: true`). Its card shows
   `public/worlds/<id>/preview.webp`.
10. **Verify in the app.** Run `npm run build`, serve it, and use Playwright (MCP or `scripts/capture.mjs`)
    to capture the sample plan in the new world. Compare with the style source (the reference image if there is one, otherwise the
    brief and `world.md`). Confirm the sky, the moving characters and, with the **World map** button, the planet match `world.md`.
    Fix and repeat until the world looks cohesive. Capture `public/worlds/<id>/preview.webp` from the real scene.
    Then load the **Single-AZ changes** sample, pick **All changes** in the Changes dropdown and capture a close-up of
    a few tinted models (repeat with the night preset if the world has `nightScene`). Each tinted model must keep its
    own colours and details under a light wash of green, yellow, red or white. If the tint looks like a solid glowing
    shape, lower that scene's `changeGlow`; if changed models are hard to spot in a bright scene, raise it toward 0.16.
11. **Run checks.** `npm run validate`, `npm run test:e2e`. Switching to the new world must not change graph,
    selection, or findings. Update `status` to `built` only when every entry is built.
12. **Report** to the user with screenshots and the model list. Commit only after the user approves.

## Rules

- Original models only. A reference image is inspiration for style, never copied or traced. The same goes for characters inspired by films.
- Blender is development-only. Judges never need it.
- Do not change another world's files while creating a new one.
- Keep descriptions in `resources.md` current if a model changes.
- Never share or copy a model file from another world.
- Never include API keys, personal paths, or secrets in a world library.

## Quick checklist

- [ ] `reference_images` lists real files in `docs/images/`, or `brief:` describes the look
- [ ] 4 `structure:*` and 12 `family:*` entries present
- [ ] Key services, the four EC2 size tiers, 3 to 5 props and 6 to 8 `fill:*` ambient terrain models described with vivid imagery
- [ ] 3 to 6 `actor:*` characters of at least two kinds, each with a vivid film-inspired look; `world.md` has Globe view, Sky and Characters sections
- [ ] `library.json` has `globe`, `sky` (gradient plus a sun, moon, clouds, stars or mist) and `ambient.actors`; no actor file shared with another world
- [ ] `world.md` has a Cinematic and visual inspiration section; most looks say `Inspired by ...`
- [ ] No model file shared with another world
- [ ] `npm run validate:worlds` passes
- [ ] GLBs exported with automatic resource plinths, statuses `built`
- [ ] `legend/*.webp` thumbnail exists for every unique resource GLB
- [ ] Hovering a resource enlarges it while scenery does not
- [ ] `library.json` written and registered
- [ ] `changeGlow` suits each scene's light (default 0.16 in bright scenes, about 0.06 to 0.1 in dark ones), and a
      Changes view close-up shows tinted models keeping their own colours
- [ ] Screenshot compared with the style source; sky, moving characters and World map planet checked
- [ ] `npm run validate` and `npm run test:e2e` pass
