# CloudWorld world libraries

Each world is a self-contained **instruction-set library**. The folder under `worlds/<world-id>/`
says how every AWS resource looks in that world and which reference image defines the style.
Kiro (with the Blender MCP) reads it to build the 3D models, and the validator checks it.

```
worlds/<world-id>/
  world.md        id, name, reference image file names, palette, lighting, camera, props, mood
  resources.md    one list entry per AWS resource family or service: vivid look + model file + status
  blender/        build_library.py: builds every model with the shared kit and writes library.json
worlds/_shared/blender/cw_kit.py   shared Blender kit: primitives, gothic and city helpers, export rules
public/worlds/<world-id>/        (generated, committed)
  library.json    resource key -> model, scale, measured height; scene and nightScene palettes
                  (lights, fog, Changes view glow), streets (road, sidewalk, lamp colours) and props
  models/*.glb    optimized models exported from Blender
  preview.webp    world-card image captured from the real scene
  legend/*.webp  transparent thumbnail of every unique selectable resource model
```

Rules:

- The renderer contains no world-specific code. It reads `library.json`. A new world is a new folder.
- A reference image is optional. If a world has one, `world.md` lists it by file name under `docs/images/`, and
  `npm run validate:worlds` fails when a listed file is missing. A world with no image needs a `brief:` line instead.
- Resource lookup order: size tier (`aws_instance.large`, from `instance_type`) -> exact service key
  (`aws_instance`) -> family key (`family:compute`) -> `family:generic`. A missing model falls back to a simple procedural shape, so a world is playable
  before every model exists.
- Required keys for every world: `structure:region`, `structure:az`, `structure:vpc`,
  `structure:subnet`, and the 12 `family:*` keys. Service keys, EC2 size tiers and props are optional
  but expected for a polished world.
- Every look in `resources.md` is vivid imagery (40+ characters): silhouette, materials, colours, signature
  details, what glows, and what it means for the AWS resource. See `worlds/_template/resources.md`.
- Every built world has a `## Cinematic and visual inspiration` section in `world.md` and most looks end with
  `Inspired by <specific film, game or place>.` Models stay original; inspirations are references only.
- Selectable resource models have the shared neon octagonal plinth and a `legend/*.webp` thumbnail; props, fill and actors do not. Hover enlarges selectable models.
- Every world fills its empty ground with `fill:*` ambient terrain (3+ models, at least one `edge` and one `open`). The validator checks it.
- Each scene palette sets `changeGlow` for its light: how strongly the Changes view tint glows on a changed model.
  Bright scenes keep the default 0.16; dark scenes use about 0.06 to 0.1 so tinted models keep their own colours
  (Haunted World and Modern City's night preset use 0.08). The validator fails a dark scene above 0.12.
- Worlds never share models. `npm run validate:glb` fails if two worlds ship identical GLB bytes.
- Models use the shared kit conventions: Blender Z up exported as glTF +Y up (no rotation in the app), at
  most three materials (`paint` vertex colours, `glow`, `neon`), Draco compression (decoder self-hosted in
  `public/draco/`).

## Adding a world with Kiro Workflows

### Before you run it

1. Open the repository in Kiro and enable **Workflows** in Workspace Configuration.
2. Open Blender. In the 3D View press `N`, open **MCP for Blender**, enable the asset/generator sources you want, and click **Start MCP Server**.
3. Optional: put one reference image under `docs/images/` (for example `Desert-Carnival.png`). A written description works without an image.

### Start the workflow

In Kiro chat, either type `/workflow-run` and select **create-world**, or ask:

> Run the `create-world` workflow. Description: "A floating desert carnival at blue hour, with brass rides, striped tents,
> date palms and lantern-lit sand paths." Reference image: `Desert-Carnival.png`.

The workflow has two inputs:

- `description`: one or many sentences. A name in the description wins; otherwise the workflow deduces a 1–3 word name and kebab-case id.
- `referenceImage`: a file inside `docs/images/`, or `none`. It is optional; the description alone is enough.

### What happens

1. **Concept (pauses for you):** the `world-builder` agent creates `worlds/<id>/world.md` and `resources.md`: palette, globe, sky,
   streets, vivid AWS-resource metaphors, EC2 size tiers, props, ambient fill and actors. It asks you to review the list. Edit any
   look you dislike, then approve it.
2. **Models:** Blender MCP runs the world's reusable `build_library.py`. The shared kit adds the selectable-resource neon plinth,
   exports Draco GLBs, and keeps props/fill/actors visually distinct.
3. **Legend:** Blender renders exact transparent thumbnails into `public/worlds/<id>/legend/` for the left Model legend.
4. **Integrate:** the agent writes `library.json`, registers the world card and captures `preview.webp` from the real scene.
5. **Inspect:** automated visual review and Blender review check lighting, models, selection, hover enlargement, console errors,
   budgets and distinctness from every other world.
6. **Verify:** format, typecheck, lint, world/GLB validators, unit tests, build and browser E2E run. The workflow does **not** commit.

Review the screenshots and new card. When you approve, tell Kiro to commit and push. GitHub Actions publishes the static Vite build and
all committed `public/worlds/<id>/` models to Pages. The manual recipe is `.kiro/skills/create-cloudworld-world/SKILL.md`.

## Existing worlds

| World           | Status  | Look                                                                                   | Reference image                  |
| --------------- | ------- | -------------------------------------------------------------------------------------- | -------------------------------- |
| `modern-city`   | built   | Los Angeles downtown: stucco low-rises to supertalls, palms, taco carts                | `docs/images/City-Theme.jpeg`    |
| `haunted-world` | built   | Vampire estate: cottages to Dracula's castle, crypts, cauldrons                        | `docs/images/Haunted-Theme.jpeg` |
| `aqua-world`    | planned | Undersea research domes. An example instruction set, not built and not shown as a card | `docs/images/Aqua-Theme.png`     |
