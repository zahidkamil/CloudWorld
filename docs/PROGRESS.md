# CloudWorld Progress

Source of truth for task status. Detailed subtasks live in `.kiro/specs/*/tasks.md`.

| #   | Task                                                         | Status                         |
| --- | ------------------------------------------------------------ | ------------------------------ |
| 1   | Executable project and Kiro source of truth                  | ✅ Done                        |
| 2   | Terraform ingestion, topology resolution, graph inspector    | ✅ Done                        |
| 3   | Multi-region 3D vertical slice and early Pages build         | ✅ Done                        |
| 4   | Expanded AWS registry, legend, shared highlighting           | ✅ Done                        |
| 5   | World library system and Modern City (Blender MCP models)    | ✅ Done                        |
| 6   | Haunted World library (Blender MCP models)                   | ✅ Done                        |
| 7   | Game interface and synchronized navigation                   | —                              |
| 8   | Region/AZ variation and saved themes                         | —                              |
| 9   | Defender rules (paused: Attack Path UI removed, engine kept) | —                              |
| 10  | Guided Defender mission (paused) and Explorer polish         | —                              |
| 11  | Aqua world (card removed; instruction set kept as example)   | ⏸ Not built                    |
| 12  | Production validation, docs, deployment                      | ✅ Live on Pages; README final |
| 13  | Create World with an LLM key (DEFERRED, likely out of scope) | —                              |

## Globe and Living Worlds (new spec, approved November 14, 2026)

Spec: `.kiro/specs/globe-and-living-worlds/`. Planet view from space, one AZ at a time, connections between AZs and regions, a sky and
ambient life per world, constant-size labels, Attack Path removed from the UI. Each task ends in a visible result and waits for approval.

| #   | Task                                                     | Status                      |
| --- | -------------------------------------------------------- | --------------------------- |
| G1  | Larger labels at a constant screen size                  | ✅ Done                     |
| G2  | Remove Attack Path from the UI                           | ✅ Done                     |
| G3  | Geography, land mask and globe maths (pure)              | ✅ Done                     |
| G4  | World map: planet scene, per-world `globe` palette       | ✅ Done                     |
| G5  | Ambient terrain and world fabric (fill the empty ground) | ✅ Done                     |
| G6  | Cinematic connection focus and World-map arcs            | ✅ Done                     |
| G7  | Selectable-resource identity and visual model legend     | ✅ Done                     |
| G8  | Sky for every world                                      | ✅ Done                     |
| G9  | Ambient life engine and City actors                      | ✅ Done                     |
| G10 | Haunted actors and distinctness                          | ✅ Done                     |
| G11 | Skill, template, validator and workflow                  | ✅ Done (awaiting approval) |
| G12 | Previews, docs and full verification                     | —                           |

Decisions: all Regions and AZs stay in one flat view (no one-AZ-at-a-time navigation); the globe is a World map toggle; one fixed sky per world (no required light/dark modes, `nightScene` stays optional); one shared land-mask planet shape with
per-world palettes; actors are procedural instanced parts, with the engine shared and models owned by each world; Attack Path is hidden,
and `engine/security` stays on disk.

World instruction sets (`worlds/modern-city`, `haunted-world`, `aqua-world`), the `create-cloudworld-world` Skill,
the `world-builder` agent and the `create-world` Kiro Workflow are written. Modern City and Haunted World are `built`. Aqua stays a `planned`
example instruction set with no card in the app; new worlds come from the `create-world` workflow with a written prompt.

## Plan Changes View (new spec, approved December 3, 2026)

Spec: `.kiro/specs/plan-changes/`. A **Changes** dropdown tints what a plan adds (green), modifies (bright yellow), removes
(red) or replaces (white) and labels each tinted resource; the rest fades like a selection, and both panels show the
changes in colour. Built on the `plan-changes` branch, all tasks together at the owner's request.

| #   | Task                                                | Status                |
| --- | --------------------------------------------------- | --------------------- |
| C1  | Spec and both change samples                        | ✅ Done               |
| C2  | Changes dropdown and tinted 3D view                 | ✅ Done               |
| C3  | Safe field diff and inspector details               | ✅ Done               |
| C4  | Colours in the legend, inspector lists and labels   | ✅ Done               |
| C5  | Verification and documentation                      | ✅ Done               |
| C6  | Owner feedback: lighter tint, white replace, labels | ✅ Done               |
| C7  | Tint glow per environment (less in dark scenes)     | ✅ Done               |
| C8  | Labels follow the Labels button; collapsible panels | ✅ Done (PR #4, live) |

Decisions: plans still load by upload, paste or sample (no CLI or local server); redaction cannot be turned off;
replacements are white and their own dropdown choice; the tint is a light wash that keeps each model's own colours;
every tinted resource is labelled; the inspector lists every changed field like `terraform plan`; the change samples
are the original samples edited in Terraform's JSON plan format by `scripts/make-change-samples.mjs`.

## Plan Changes summary

- The parser now keeps a display-safe field diff for every create, update, delete and replace: old → new text per
  field, "(known after apply)", the fields that force a replacement, the replacement order and Terraform's reason.
  Values Terraform marks sensitive on either side, and secret-looking keys, never leave the parser; only "sensitive value
  changed" is shown. Deposed objects are skipped with a warning.
- The tint is a translucent wash (painted colours 30%, windows 35%) so every model keeps its own colours and details;
  the neon base ring takes the change colour almost fully. Every tinted resource gets a compact label with its symbol
  and a border in the change colour, visible from any distance.
- The tint's glow is set per scene palette (`changeGlow`): 0.16 by default for bright scenes, 0.08 in Haunted World
  and Modern City's night preset. `validate:worlds` fails a dark scene above 0.12, and the `create-cloudworld-world`
  skill and `create-world` workflow tell new worlds to set it for their environment.
- Dimmed and faded materials now draw in a single pass, so the Changes view (and selection focus) uses fewer draw calls
  than the normal world: 463 vs 494 for Multi-region changes in Modern City, 533 vs 568 in Haunted World.
- Single-AZ changes (+2 ~5 -1 -/+1, 23 landmarks) and Multi-region changes (+3 ~5 -2 -/+1, 63 landmarks) are bundled.
- C8: resource names follow the **Labels** button. With Labels off, only the hovered and selected resource are named.
  With Labels on, a selection names its linked resources and the Changes view names its tinted resources; with no focus
  every resource is named. Panel colours are unchanged. The Model legend and Infrastructure panel collapse to a tab.
  The Aqua card is removed. The README is final.
- 261 unit tests and 87 Playwright tests pass on Chromium, Firefox and WebKit. PRs #1 to #4 are merged; every merge to
  `main` deploys to GitHub Pages, and the deploy for PR #4 succeeded.

## Cross-browser coverage

`npm run test:e2e` runs every functional test on Chromium, Firefox, and WebKit (21 tests at Task 1):
WebGL 2 availability, Three.js frame rendering (frames, draw calls, triangles), theme switching,
navigation and mode state, and camera drag. Only `@visual` pixel baselines are Chromium-only.

## Start menu and Attack Path (added after Task 2; the mission picker and Attack Path were removed in G2)

Start menu (World, Settings), world select, mission picker, saved defaults, locked Aqua card, and the Attack Path panel with a first real
rule (open sensitive ports) are done. Attack paths across resources, more rules, and 3D finding markers stay in Task 9.
Hooks added: visual review (Playwright MCP), Blender model review (Blender MCP), GLB validation on save. The `create-world` workflow now takes
a plain description and deduces the world name.

## Linked-resource labels (after G10; since C8 shown with the Labels button)

- Selecting a resource now also names every resource linked to it: direct dependencies get a cyan-bordered label and
  shared peers an amber dashed one, matching their connection lines. Linked labels are smaller than the selected label,
  drawn below it, and visible at any camera distance. Clearing the selection removes them.

## G11 summary (awaiting approval)

- A new world made with the `create-world` workflow now gets a **globe** (its planet on the World map), a **sky** (gradient plus a
  sun, moon, clouds, stars or mist) and 3 to 6 animated **characters** (`actor:*`), each written as a vivid character sheet inspired
  by specific films, games or places. The template (`worlds/_template`), the `create-cloudworld-world` skill, every step of the
  `create-world` recipe and the `world-builder` agent ask for them.
- A reference image is optional and inspiration only (mood, palette, silhouettes; never copied or traced). The description alone
  defines a world.
- `npm run validate:worlds` fails a `built` world without a complete globe palette, a sky with at least one feature, or 3+ actors of 2+
  kinds backed by 3+ `actor:*` entries (`livingWorldProblems`). Modern City and Haunted World pass unchanged; planned worlds are not checked.
- Aqua's instruction set gained five planned characters (reef fish, glow plankton, jellyfish, manta ray, dome researcher).
- Guard tests keep the template, skill and recipe in step with the validator (`scripts/world-recipe.test.ts`). 271 unit tests pass;
  no app code changed, so the Playwright suite was not re-run.
- Not covered: the recipe's concept prompt still does not ask for the `fill:*` ambient terrain that the validator requires of a built world.
- Model building is split across two new agents in `.kiro/agents/`. `world-resource-builder` builds the AWS landmarks into
  `blender/resource_models.py`. `world-background-builder` builds the characters (walkers, vehicles, flyers, swimmers with named,
  animated parts), props, fill, sky and planet into `blender/background_models.py`. `world-builder` assembles both into
  `build_library.py` and `library.json`. A new optional workflow input, `awsIconInspiration`, lets the resource builder take each
  service's motif from the AWS icons in `third_party/aws-icons/` without reproducing them.

## G10 summary

- Haunted World now has nine original Blender actor models inspired by classic gothic and Halloween cinema: zombies,
  bats, Dracula, a vampire countess, Frankenstein's monster, a mummy, a broom-riding witch, skeletons and a werewolf.
  Film references guide silhouette, palette and movement only; no character design is copied.
- Per-actor motion data gives the procession distinct movement: zombies and mummies shamble, Dracula floats,
  vampires stalk, Frankenstein's monster lumbers, skeletons skitter, werewolves trot, bats flutter erratically and
  the witch glides. Empty-lot routes let graveyard actors circle tombstones without entering resource lots.
- The sample places 113 Haunted actors while remaining at 550 draw calls. Ambient actors receive world lighting but
  skip individual shadow-map passes, keeping both worlds below the 600-call budget. Reduced motion freezes route and
  part animation in seeded static poses.
- Distinctness tests now include ambient actor files, GLB bytes and behaviour configurations. Modern City and Haunted
  World share the engine and graph semantics only; their actor art and movement tables remain separate.

## G9 summary

- A shared `ambient` engine now plans deterministic, seeded routes on sidewalks, traffic lanes and in the sky. Actors
  vary their starting phase, direction and speed, but never change the infrastructure layout. Day/night filters are
  data-driven, and reduced motion freezes actors in stable static poses.
- Actor GLBs keep named Blender parts (`body`, legs, arms, wheels, wings and tails). Each part is instanced across all
  copies of one actor and animated in code, with no skeletal clips or pointer interaction. The sample renders 99 City
  actors by day and 72 at night while staying at 476 draw calls, below the 600-call budget.
- Modern City adds four original Blender actors: coral electric taxis, colourful pedestrians, golden street dogs and
  white-and-coral gulls. Cars stay in lanes, people and dogs use sidewalks, and daylight gulls circle above blocks.
- Haunted remains unchanged in G9. Zombies and bats are G10; requiring every new-world concept to identify its ambient
  life is G11 (done).

## G7 summary

- Every selectable AWS landmark now grows smoothly to 118% on hover and has an automatic neon octagonal plinth baked into its GLB.
  Files prefixed `fill-`, `prop-` or `actor-` never get the plinth, so scenery remains visually distinct and never enlarges.
- A left Model legend shows the exact rendered Blender silhouette for every Terraform type in the loaded plan. EC2 shows all size-tier
  variants used by the plan. Clicking a row highlights every resource of that type.
- Blender rendered 54 transparent legend thumbnails (144px WebP, about 268 KB total). Built-world validation requires one for every
  unique resource GLB. The world-card previews were recaptured from the current filled, plinth-marked scenes.

## G6 summary

- Selecting a service now enters cinematic focus mode without recolouring the Blender models: the selection keeps its authored details
  inside the gold selection ring; direct dependencies use restrained cyan solid arcs and pulsing ground circles; shared peers use amber
  dashed arcs and ground circles. Unrelated resources drop to 18% opacity, while islands, paths, streets, props and ambient terrain fade
  behind the relationship graph.
- The World map aggregates graph edges and shared groups into Region/Global and AZ arcs. A selected resource's arcs turn white and
  unrelated arcs nearly disappear; a label shows the aggregated connection count. The map remains a location view, and every Region
  and AZ still appears together in the default world.
- No graph or layout changes. Reduced motion freezes pulses. Clearing selection restores the whole world.

## Tasks 5 and 6 summary

- Both worlds are original Blender MCP libraries built from scripts (`worlds/<id>/blender/build_library.py`) on a shared kit
  (`worlds/_shared/blender/cw_kit.py`): Blender Z up exported +Y up (no rotation in the app), three materials (vertex-coloured
  `paint`, `glow`, `neon`) joined per material, Draco with the decoder self-hosted in `public/draco/`.
- **Modern City** is a sunlit Los Angeles downtown: 31 GLBs. EC2 is sized by `instance_type`: stucco low-rise with a mural (nano/micro),
  turquoise Art Deco loft (small/medium), glass curtain-wall tower (large/xlarge), crowned glass supertall (2xlarge+). RDS is a
  Griffith-style domed observatory, DynamoDB a tank refinery, Lambda a food truck, the load balancer the Four Level Interchange, the
  internet gateway the Sixth Street Viaduct, IAM City Hall, CloudWatch Union Station. Palm-lined streets (`streets.treeStyle: palm`).
  Props: convertibles, taco carts, juice shacks, shop rows.
- **Haunted World** is a vampire estate: 32 GLBs. EC2 grows from a crooked cottage to a Victorian house, a gated manor and Dracula's
  castle. RDS is a round moon crypt, DynamoDB a cauldron brewery, the internet gateway a castle gatehouse. Props: hearses, pumpkin
  heaps, ghosts, little graveyards, dead trees with fairy lights. Orange lantern pools on cobbled lanes.
- Library data drives the renderer: `scene`/`nightScene` palettes, `streets` (ring roads, sidewalks, lamps, light pools, trees) and
  `props` (road, sidewalk, empty lot) placed deterministically and instanced. Labels and beacons use measured model heights.
- Sample plan instance types now vary (`t3.micro`, `t3.small`, `m5.large`, `c6i.xlarge`, `m5.2xlarge`) so the size tiers show.
- Checks: validator enforces vivid looks (40+ characters), tier and prop keys, and no identical GLB shared between worlds; a unit
  test checks distinct files, palettes and streets. The skill, template, README and `create-world` workflow now require vivid
  imagery, size tiers and props.
- Open: selective bloom is not added (no post-processing yet); emissive strength is tuned so windows stay saturated.

## Task 4 summary

- Registry now covers the requested ECS, EKS, API Gateway, CloudFront, DynamoDB, ElastiCache, EFS, EBS, SQS, SNS, Kinesis, EventBridge, Route 53, CloudWatch, KMS, Secrets Manager, WAFv2, VPC endpoint and Transit Gateway catalog, with exact service metadata and family fallbacks for unknown AWS types.
- The resource legend can highlight every resource of one type. Hover / selected nameplates show `Type (name)`; the Labels button shows every resource nameplate.

## Task 3 summary

- The sample opens automatically when a world starts. The graph becomes a world: a Global hub, one island per region with a district per AZ plus regional services, and a landmark per resource (silhouette families: tower, drum, silos, gate, roundabout, vault, pavilion, mailbox, mast, fence, pad, block).
- Hover, click, click-to-focus (camera glides), selection beacon, dependency lines, peers glow, others dim to 35%. The panel, legend and 3D scene share one selection store.
- Region accents are at least 60 degrees apart; AZ tints vary lightness by at most 6%.
- Landmarks are procedural placeholders. Blender libraries replace them in Tasks 5 and 6. Task 4 adds readable `Type (name)` hover labels, selected persistent labels, and a toggleable all-resource label layer.
- Final world acceptance requires distinct library models and layouts: Modern City stays bright/pastel, while Haunted World is dark indigo/blue stone with vivid orange lantern pools and teal spectral contrast.
- `.github/workflows/ci.yml` and `deploy.yml` are written but nothing is published until the owner enables Pages (Settings, Pages, Source: GitHub Actions).
- Local Playwright runs use 2 workers: software WebGL starves with more.

## Notes

- Reference images: `docs/images/City-Theme.jpeg`, `Haunted-Theme.jpeg`, `Aqua-Theme.png`, `Game.png`. Images are optional for new worlds and inspiration only (a written brief works).
- Playwright MCP needs Google Chrome installed (`chrome` channel). Until then, screenshots use
  `scripts/capture.mjs` with Playwright's bundled Chromium.
- `minimatch` is overridden to `^11.0.8` to clear GHSA-g3hv-75wg-m249 in typescript-eslint's dev dependency.

## AWS Icons world (merged to `main` in 1936b0b, in progress)

- New world `aws-icons`: every resource is its official AWS Architecture Icon, extruded into a standing tile on a dark plinth. 51 GLBs, legend thumbnails and preview generated by `scripts/build-aws-icon-models.mjs` from `worlds/aws-icons/icon-map.json` (icon pack unzipped in gitignored `third_party/aws-icons/`).
- Status `in-progress` (no fill, props or actors). AWS icons are AWS trademarks and must stay unmodified.
- `scripts/capture-world.mjs` opens a world with a bundled sample and saves a screenshot.
