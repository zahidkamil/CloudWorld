# CloudWorld

Turn an AWS Terraform plan into an interactive 3D game world. Every Region becomes a floating island, every
Availability Zone a district, and every resource a landmark you can click, inspect and trace. Load a plan of
infrastructure that already exists, and CloudWorld shows what Terraform will add, change, remove or replace.

**Live site:** https://zahidkamil.github.io/CloudWorld/

**Demo Video:** https://github.com/user-attachments/assets/2b99bf8d-bfa1-4c96-98b8-c74da9af483d

<p align="center">
<img width="800" height="450" alt="IntroStartKiro-ezgif com-optimize" src="https://github.com/user-attachments/assets/dd1e1df7-1f44-4580-b16b-dc18979aef32" />
</p>

Everything runs in your browser. No AWS credentials, backend, account or install is needed, and your plan never leaves
your machine.

Built for the Kiroween Skeleton Crew hackathon with Kiro: specs, steering, hooks, a skill, a custom agent and a Kiro
Workflow (see [Built with Kiro](#built-with-kiro)).

## Try it in one minute

1. Open the live site and choose **World**, then **Modern City** or **Haunted World**. The multi-region sample loads by
   itself.
2. Drag to orbit, right-drag to pan, scroll to zoom. Click a building to select it: its dependencies get cyan rings and
   lines, shared peers amber, and everything else fades.
3. Press **World map** to see where the Regions and AZs are on Earth, then **Back to world**.
4. Press **Import plan**, choose **Single-AZ changes**, then **Load world**, and pick **All changes** in the
   **Changes** dropdown (see below).

## The two worlds

| World         | Look                                                                                                                                                            |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Modern City   | A sunlit Los Angeles downtown: stucco low-rises to glass supertalls (sized by EC2 instance type), palms, taco trucks, traffic, pedestrians. Has a night preset. |
| Haunted World | A moonlit vampire estate: cottages to Dracula's castle, crypts, cauldron breweries, fog, bats and a monster procession.                                         |

Both worlds read the same graph. Switching worlds never changes the layout, the selection or the plan. Every model is
original and made in Blender through the Blender MCP.

<p align="center">
  <img src="docs/images/dependencies.png"
       alt="Terraform 3D Visualizes"
       width="800">
</p>

## Finding your way around

- **Left: Model legend.** The exact model each AWS type uses in this world, with counts. Click a row to highlight every
  resource of that type.
- **Right: Infrastructure.** Every resource, by type or by location. Click one to fly to it and see its details,
  relationships and planned change.
- Both panels collapse with their arrow button (‹ or ›) into a small tab, so the world can use the full width. Click
  the tab to bring the panel back.
- **Labels** names resources in the world. With nothing selected it names every resource. While a resource is selected,
  it names that resource and its linked resources. While the Changes view is on, it names the changed resources.
  Hovering a resource always shows its `Type (name)`, and the selected resource keeps its label.
- **Fit view** frames the whole world. **Night lights** switches Modern City to its night preset.

## See what a plan changes

<p align="center">
  <img src="docs/images/changes.png"
       alt="Terraform 3D Visualizes"
       width="800">
</p>

A plan of infrastructure that already exists records what Terraform will do to each resource. Pick a choice in the
**Changes** dropdown in the top bar:

| Choice         | Terraform | Tint          |
| -------------- | --------- | ------------- |
| `+ Added`      | create    | green         |
| `~ Modified`   | update    | bright yellow |
| `- Removed`    | destroy   | red           |
| `-/+ Replaced` | replace   | white         |

- `All changes` tints all four. The tint is a light wash, so each model keeps its own colours, and the neon ring at its
  base takes the change colour. Everything else fades, as it does when you select a resource.
- The left Model legend counts the changes per type (`EC2 instance ~2`). The right panel colours the changed resources
  with their Terraform symbol.
- Select a changed resource to see each changed field as old → new value, like `terraform plan` output
  (`instance_type t3.micro → t3.small`), including the fields that force a replacement and the values known only
  after apply.
- Press **Labels** to name the changed resources in the world.
- `Changes: off` restores the normal world.

No plan with changes at hand? The bundled **Single-AZ changes** (+2 ~5 -1 -/+1) and **Multi-region changes**
(+3 ~5 -2 -/+1) samples show every kind of change (see `samples/README.md`).

## Using your own plan

`terraform apply` is never needed. CloudWorld reads a plan, not your cloud.

```bash
cd your-terraform-directory
terraform init                          # once, downloads providers
terraform plan -out=plan.tfplan         # needs the AWS credentials your plan normally uses
terraform show -json plan.tfplan > plan.json
```

Press **Import plan**, then upload or paste `plan.json`. CloudWorld previews it, and only replaces the current world
when you press **Load world**.

- No AWS account handy? `samples/terraform/` has the configurations behind the bundled samples, with mock credentials.
- Already applied? `terraform show -json > plan.json` (no plan file) exports state instead. It works, but it has no
  configuration section, so some relationships will be missing. A plan file gives the best result.
- Terraform workspaces and root modules with several providers are fine. Non-AWS resources are skipped.

## Privacy and security

- Plans are read in your browser and kept in memory only. They are never uploaded, stored or logged.
- Values Terraform marks sensitive, on either side of a change, and fields whose names look like secrets (`password`,
  `token`, `user_data`...) are removed while the plan is read. They never appear in the world or the panels: a changed
  secret shows as "sensitive value changed".
- `plan.json` itself still contains secrets in plain text (that is how `terraform show -json` works). Do not commit or
  share it.

## Create your own world

New worlds are made with the **`create-world` Kiro Workflow** from a short written description. A reference image is
optional and only inspires the look.

1. Open this repository in Kiro and enable **Workflows** (Workspace Configuration).
2. Open Blender, then start the **MCP for Blender** server (3D View, press `N`, **MCP for Blender**,
   **Start MCP Server**).
3. In Kiro chat, type `/workflow-run` and choose **create-world** (a form asks for the inputs), or ask, for example:

   > Run the `create-world` workflow. Description: "A cozy mushroom village under giant glowing toadstools, with
   > lantern-lit paths and a misty forest floor." Reference image: none.

   | Input                | Value                                                                                         |
   | -------------------- | --------------------------------------------------------------------------------------------- |
   | `description`        | Your world in one or more sentences. A name you include is kept.                              |
   | `referenceImage`     | A file in `docs/images/`, or `none`. Inspiration only.                                        |
   | `awsIconInspiration` | Optional, off by default. Only `yes` turns it on; empty, `no` or anything else leaves it off. |

   With `AWS icon inspiration: yes`, each AWS resource takes its motif from the official AWS Architecture Icons. Unzip the
   icon package into `third_party/aws-icons/` first (gitignored). Models never copy an icon, glyph or logo.

4. The workflow deduces the name, writes how every AWS resource looks (`worlds/<id>/resources.md`), the world's sky and
   planet, and the animated characters who live there, each inspired by specific films, games or places. It pauses so you
   can edit those looks. Then `world-resource-builder` builds the AWS landmarks and `world-background-builder` builds the
   moving characters, props, sky and planet. `world-builder` assembles `library.json`, adds the world card, captures its
   preview and runs every check. Everything happens on a new branch, `world/<id>`, made from the latest `main` (start
   with a clean working tree). It never commits; you review the screenshots, then commit and open a pull request.

The manual recipe is the `create-cloudworld-world` skill (`.kiro/skills/`), and `worlds/README.md` explains the
library format. `worlds/aqua-world/` is an example description that has not been built, so it has no card.

## Known limits

- **AWS only.** Other providers' resources are skipped.
- **Large plans.** Above 600 resources CloudWorld shows a performance warning. Plans over 15 MB are rejected.
- **Values that Terraform does not mark sensitive are shown**, as in `terraform plan` output. A secret embedded in an
  ordinary field (for example a password inside a URL) would be visible.
- **Relationships** come from the plan's configuration references, plus IDs and ARNs that already exist. A resource
  whose ID is its name (an IAM role, a DynamoDB table) can be linked to another resource that happens to use the same
  string.
- **Changes view** covers create, update, delete and replace. Drift, output changes and moved or imported resources are
  not shown.
- **CloudWorld Defender** (attack paths, findings, remediation) is paused. The rules engine stays in
  `src/engine/security`, but nothing in the UI uses it yet.
- **Creating a world inside the app** from an LLM prompt is not available; worlds are created with the Kiro Workflow.
- **Screens** need WebGL 2 (current Chrome, Edge, Firefox or Safari). Below 900 px wide, the Model legend is
  hidden and the Infrastructure panel sits over the world.

## Built with Kiro

- **Specs** in `.kiro/specs/` drove every feature: requirements, design and tasks (game foundation, game interface,
  theme composer, globe and living worlds, plan changes, GitHub Pages deployment).
- **Steering** in `.kiro/steering/` sets the product scope, tech stack, project structure and visual-quality rules.
- **Hooks** in `.kiro/hooks/` validate source files, world libraries and GLB models on save, and run visual and
  Blender model reviews.
- **Skill** `create-cloudworld-world`, three **agents** (`world-builder`, `world-resource-builder` for the AWS landmarks,
  `world-background-builder` for the moving characters, props, sky and planet) and the **`create-world` Kiro Workflow** turn a
  description into a finished world.
- **MCP servers:** Blender (models and legend thumbnails), Playwright (visual review), Terraform (AWS resource schemas).

## Local development

Node 22 or later and npm.

```bash
npm ci
npm run dev             # http://localhost:5173/CloudWorld/
npm run validate        # typecheck, lint, world and GLB validation, unit tests
npm run test:e2e        # Playwright on Chromium, Firefox and WebKit against the production build
npm run build           # production build in dist/
npm run review:visual   # lighting, selection and console check of every world (needs `npm run preview`)
```

`main` deploys to GitHub Pages through GitHub Actions after every check passes.

## Project layout

```
src/engine/   parser, graph, registry, topology, layout and the shared 3D renderer (no UI imports)
src/themes/   world list, library loader, scenery, sky, ambient life and the World map
src/ui/       menus, HUD, Model legend, Infrastructure panel, import dialog
src/samples/  bundled Terraform plans
worlds/       per-world instruction sets and Blender build scripts
public/worlds/  per-world models, library.json, legend thumbnails and preview
```

See `.kiro/steering/structure.md` for details. Progress is in `docs/PROGRESS.md`.

## Credits

- Planet land shapes: [Natural Earth](https://www.naturalearthdata.com/) 1:110m land (public domain), baked by
  `npm run bake:land-mask`.
- All 3D models are original, built in Blender for this project. Films, games and places named in `worlds/*/world.md`
  inspired their style only.
