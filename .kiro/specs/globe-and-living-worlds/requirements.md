# Requirements: Globe and Living Worlds

Approved November 14, 2026. Extends the theme-composer and game-interface specs.

## Introduction

CloudWorld shows every Region and Availability Zone together in one flat world, as it always has. This spec adds a
**World map**: a planet seen from space that shows where those Regions and AZs are on Earth. Every world also gets its own planet
colours, sky and animated ambient life. Attack Path leaves the UI.

**Revised November 29, 2026:** the earlier "one AZ at a time, fly between places" navigation was dropped. All Regions and AZs
stay in one view, and the globe is a location map you open and close.

## Requirements

### R1 One world, one view

1. The world opens as the flat diorama with every Region, every AZ and the Global hub together, exactly as before.
2. The HUD has a **World map** button. It switches to the globe, and **Back to world** returns to the diorama. Selection,
   highlights and the loaded plan are unchanged by switching.
3. Selecting a resource anywhere (panel, legend, search) focuses it in the diorama, as before.

### R2 Connections

1. In the diorama, links between resources in different AZs or Regions are visible when you select a resource (dependency lines).
2. The World map shows arcs between Regions, and between AZs inside a Region, for every relationship that crosses them.
3. A link aggregates every graph edge between two places (count and kinds). Hover lists them.
4. Selecting a resource lights up its own links on both views. In the world, direct dependencies use restrained cyan solid arcs and ground circles; shared peers use amber dashed arcs and ground circles. Blender models keep their authored colours and structure—no cyan or gold body wash. Unrelated resources and ambient scenery recede without moving or disappearing.
5. Clearing selection restores the complete world. Reduced motion freezes decorative pulses.

### R3 Planet

1. All worlds share one continent shape (a public-domain land mask, `public/globe/land-mask.png`). Each world supplies its own palette,
   atmosphere, stars and spin in `library.json` (`globe`).
2. City reads as a bright blue Earth. Haunted reads as a dark indigo planet with orange coasts and teal mist.

### R4 Sky

1. Each world has one fixed sky that suits its mood (`sky` in `library.json`): City bright blue with a sun and clouds,
   Haunted a dark night with a moon and stars, Aqua a colour that suits it.
2. The sky is part of the diorama and fades out when the World map is open.
3. Light and dark modes are not required. `nightScene` stays optional, and the HUD toggle shows only for worlds that define it.

### R5 Ambient life

1. Each world has animated actors (`ambient` in `library.json`): City people walking, cars driving, pets trotting and birds
   flying; Haunted zombies, Dracula, vampires, Frankenstein's monster, a mummy, skeletons and werewolves walking, with
   bats and a witch flying; Aqua fish swimming.
2. The engine, behaviours (walker, vehicle, flyer, swimmer) and the Blender pipeline are shared. Every world builds its own
   actor models and layouts. No actor file is shared between worlds.
3. Actors are instanced parts animated in code, and stay inside the draw-call budget. Reduced motion shows static poses.

### R6 Labels

1. A resource label is the same readable size on screen from any camera distance.
2. Hovered and selected labels are always shown and drawn on top. The all-labels layer only shows labels near the camera.

### R7 Attack Path removed from the UI

1. No Attack Path panel, mission picker or default-mission setting. The menu goes World, then Start.
2. `engine/security` stays on disk, unmounted, for later.

### R8 World creation

1. The `create-cloudworld-world` skill, template, workflow and validator require a `globe` palette, a `sky`, an `ambient`
   block with `actor:*` entries (walker, flyer, swimmer) and the existing vivid imagery rules. The validator enforces them
   for `built` worlds: a sky with a gradient and at least one of sun, moon, clouds, stars or mist; every globe colour; and 3+
   actors of 2+ kinds, each with an `actor:*` entry in `resources.md`.
2. A reference image is optional and inspiration only. A written description is enough to create a world.

### R9 Ambient terrain

1. The ground between districts is never bare. Each world fills it with its own fabric from `library.json` (`fill`): City blocks, palms,
   parking and a skyline; Haunted graveyards, cypress, a ruined chapel and a distant castle.
2. Fill is deterministic from the layout, decorative, never selectable, and never overlaps a district or a landmark.
3. Fill models are original per world (no file shared), instanced, and stay inside the draw-call cap.
4. The City ground colour reads as an urban slab, not desert.

### R10 Selectable-resource identity

1. Every actual AWS resource enlarges to 118% on hover, keeps a readable label and has a consistent neon octagonal plinth.
2. Ambient fill, props and actors never use the plinth and never enlarge, so they cannot be mistaken for resources.
3. A left Model legend shows an exact thumbnail of every resource type's resolved Blender model; clicking one highlights that type.
4. New-world workflows render and validate the thumbnails and include these affordances automatically.

## Non-goals

- Bending the diorama onto the sphere. Dioramas stay flat; the camera dives to the place.
- Skeletal animation clips. Actors are procedural parts.
- Required light/dark modes for every world.
